import { ROLE_TEMPLATES } from '../data/seedData';

export const AUTH_GATE_LABELS = {
  none: 'No Password',
  user_password: "User's Password / PIN",
  supervisor_password: 'Supervisor Password',
};

export const AUTH_GATE_SHORT = {
  none: 'Direct',
  user_password: 'User Pass',
  supervisor_password: 'Sup Pass',
};

export const AUTH_METHOD_LABELS = {
  password_and_pin: 'Password + Quick PIN',
  password_only: 'Password Only',
  pin_only: 'Quick PIN Only',
};

export function formatWindowLabel(minutes) {
  if (minutes < 0) return 'Same Day / Unlimited';
  if (minutes < 60) return `${minutes} mins`;
  const hrs = minutes / 60;
  return `${hrs} hr${hrs === 1 ? '' : 's'}`;
}

export function detectMatchingRole(permissions) {
  const serialized = JSON.stringify(permissions);
  for (const role of ROLE_TEMPLATES) {
    if (JSON.stringify(role.permissions) === serialized) {
      return role.id;
    }
  }
  return 'custom';
}

export function countEnabledBooleans(permissions) {
  let enabled = 0;
  let total = 0;
  for (const group of Object.values(permissions)) {
    for (const val of Object.values(group)) {
      if (typeof val === 'boolean') {
        total += 1;
        if (val) enabled += 1;
      }
    }
  }
  return { enabled, total };
}

export function evaluateClientAction({
  user,
  counter,
  billState,
  action,
  reprintAttemptCount = 1,
  minutesSincePrint = 10,
}) {
  const p = user.permissions;

  if (user.status !== 'active') {
    return {
      decision: 'DENIED',
      authGate: 'none',
      headline: `Account ${user.status.toUpperCase()}`,
      explanation: `${user.fullName}'s account status is "${user.status}". Client POS access and all billing actions are blocked until an admin activates or unlocks the user.`,
      matchedRules: [`User Status = ${user.status}`],
    };
  }

  if (!p.clientAndStoreOps.canLoginToClient) {
    return {
      decision: 'DENIED',
      authGate: 'none',
      headline: 'Client POS Login Disabled',
      explanation: `"Can Login to Client POS" is turned OFF for ${user.fullName}.`,
      matchedRules: ['clientAndStoreOps.canLoginToClient = false'],
    };
  }

  const counterAllowed =
    user.allowedCounterIds.includes('ALL') || user.allowedCounterIds.includes(counter.id);
  if (!counterAllowed && (counter.restrictToAssignedUsers || action === 'client_login')) {
    return {
      decision: 'DENIED',
      authGate: 'none',
      headline: `Not Authorized for ${counter.name}`,
      explanation: `${user.fullName} is not assigned to ${counter.name} (${counter.section}). Add ${counter.name} or grant "All Counters" access.`,
      matchedRules: [`allowedCounterIds does not include #${counter.id} (${counter.name})`],
    };
  }

  if (action === 'client_login') {
    if (user.loginConfig.forcePasswordReset) {
      return {
        decision: 'AUTH_REQUIRED',
        authGate: 'user_password',
        headline: 'Login Permitted — Password Reset Required',
        explanation: `${user.fullName} may sign into ${counter.name} via ${AUTH_METHOD_LABELS[user.loginConfig.authMethod]}, and will be prompted to set a new password immediately.`,
        matchedRules: [
          `authMethod = ${user.loginConfig.authMethod}`,
          'forcePasswordReset = true',
        ],
      };
    }
    return {
      decision: 'ALLOWED',
      authGate: 'none',
      headline: `Client Login Allowed on ${counter.name}`,
      explanation: `${user.fullName} can log into ${counter.name} using ${AUTH_METHOD_LABELS[user.loginConfig.authMethod]}.`,
      matchedRules: [
        'canLoginToClient = true',
        `Counter access verified (${counter.name})`,
      ],
    };
  }

  if (action === 'edit_before_print') {
    if (billState === 'printed_unpaid' || billState === 'completed_paid') {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Bill Already Printed — Use Post-Print Edit Rules',
        explanation:
          'This bill is already past the draft stage. Pre-print rules only apply to New Cart or Held Bills.',
        matchedRules: [`billState = ${billState}`],
      };
    }
    const allowed =
      billState === 'held_bill'
        ? p.billEditBeforePrint.modifyHeldBill && p.billEditBeforePrint.addOrRemoveItems
        : p.billEditBeforePrint.addOrRemoveItems && p.billEditBeforePrint.editItemQuantity;
    return allowed
      ? {
          decision: 'ALLOWED',
          authGate: 'none',
          headline: 'Pre-Print Bill Edit Allowed',
          explanation: `${user.fullName} can add/remove items, adjust quantities, and modify bill details before printing.`,
          matchedRules: [
            `addOrRemoveItems = ${p.billEditBeforePrint.addOrRemoveItems}`,
            `editItemQuantity = ${p.billEditBeforePrint.editItemQuantity}`,
            ...(billState === 'held_bill'
              ? [`modifyHeldBill = ${p.billEditBeforePrint.modifyHeldBill}`]
              : []),
          ],
        }
      : {
          decision: 'DENIED',
          authGate: 'none',
          headline: 'Pre-Print Edit Restricted',
          explanation: `${user.fullName} lacks permission to edit items or held bills before bill print.`,
          matchedRules: [
            `addOrRemoveItems = ${p.billEditBeforePrint.addOrRemoveItems}`,
            `modifyHeldBill = ${p.billEditBeforePrint.modifyHeldBill}`,
          ],
        };
  }

  if (action === 'edit_after_print') {
    if (billState === 'draft_cart' || billState === 'held_bill') {
      return {
        decision: 'ALLOWED',
        authGate: 'none',
        headline: 'Bill Not Printed Yet',
        explanation: 'Bill is still pre-print; post-print restrictions do not apply yet.',
        matchedRules: [`billState = ${billState}`],
      };
    }
    if (!p.billEditAfterPrint.editItemsAfterPrint) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Editing After Printed Bill Blocked',
        explanation: `${user.fullName} is blocked from modifying items on printed bills in FreshMart POS.`,
        matchedRules: ['billEditAfterPrint.editItemsAfterPrint = false'],
      };
    }
    if (billState === 'completed_paid' && !p.billEditAfterPrint.editCompletedPaidBill) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Completed / Paid Bill Locked',
        explanation: `${user.fullName} can edit unpaid printed bills, but editing already Paid/Completed bills is disabled.`,
        matchedRules: ['billEditAfterPrint.editCompletedPaidBill = false'],
      };
    }
    if (
      p.billEditAfterPrint.editWindowMinutes > 0 &&
      minutesSincePrint > p.billEditAfterPrint.editWindowMinutes
    ) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Post-Print Edit Window Expired',
        explanation: `Bill was printed ${minutesSincePrint}m ago, exceeding ${user.fullName}'s ${p.billEditAfterPrint.editWindowMinutes}m post-print edit window.`,
        matchedRules: [`editWindowMinutes = ${p.billEditAfterPrint.editWindowMinutes}m`],
      };
    }
    const gate = p.billEditAfterPrint.authGate;
    return {
      decision: gate === 'none' ? 'ALLOWED' : 'AUTH_REQUIRED',
      authGate: gate,
      headline:
        gate === 'none'
          ? 'Post-Print Edit Allowed Directly'
          : `Post-Print Edit Requires ${AUTH_GATE_LABELS[gate]}`,
      explanation: `${
        gate === 'none'
          ? 'Direct access granted.'
          : `Client POS will prompt for ${AUTH_GATE_LABELS[gate]}.`
      }${
        p.billEditAfterPrint.requireAuditReason
          ? ' Operator must also enter an audit reason.'
          : ''
      }`,
      matchedRules: [
        'editItemsAfterPrint = true',
        `authGate = ${gate}`,
        `requireAuditReason = ${p.billEditAfterPrint.requireAuditReason}`,
      ],
    };
  }

  if (action === 'void_printed_bill') {
    if (!p.billEditAfterPrint.voidPrintedBill) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Void Printed Bill Denied',
        explanation: `${user.fullName} does not have permission to void/cancel printed bills.`,
        matchedRules: ['billEditAfterPrint.voidPrintedBill = false'],
      };
    }
    const gate = p.billEditAfterPrint.authGate;
    return {
      decision: gate === 'none' ? 'ALLOWED' : 'AUTH_REQUIRED',
      authGate: gate,
      headline:
        gate === 'none'
          ? 'Void Printed Bill Allowed'
          : `Void Requires ${AUTH_GATE_LABELS[gate]}`,
      explanation: `Voiding a printed bill is enabled${
        gate === 'none'
          ? ' without password challenge.'
          : ` after verifying ${AUTH_GATE_LABELS[gate]}.`
      }`,
      matchedRules: ['voidPrintedBill = true', `authGate = ${gate}`],
    };
  }

  if (action === 'edit_token_before_prepare' || action === 'edit_token_after_print') {
    const canEdit =
      action === 'edit_token_before_prepare'
        ? p.tokenControl.editTokenBeforePrepare
        : p.tokenControl.editTokenAfterPrint;
    if (!canEdit) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline:
          action === 'edit_token_before_prepare'
            ? 'Token Edit Before Prepare Blocked'
            : 'Token Edit After Print Blocked',
        explanation: `${user.fullName} is not permitted to ${
          action === 'edit_token_before_prepare'
            ? 'modify open packing/pickup tokens'
            : 'modify tokens after the token slip has been printed'
        }.`,
        matchedRules: [
          `tokenControl.${
            action === 'edit_token_before_prepare'
              ? 'editTokenBeforePrepare'
              : 'editTokenAfterPrint'
          } = false`,
        ],
      };
    }
    const gate = p.tokenControl.authGateForTokenEdit;
    return {
      decision: gate === 'none' ? 'ALLOWED' : 'AUTH_REQUIRED',
      authGate: gate,
      headline:
        gate === 'none'
          ? 'Token Edit Allowed Directly'
          : `Token Edit Requires ${AUTH_GATE_LABELS[gate]}`,
      explanation: `FreshMart Client will ${
        gate === 'none'
          ? 'allow modifying Token items immediately.'
          : `challenge for ${AUTH_GATE_LABELS[gate]} before updating the Token.`
      }`,
      matchedRules: [`authGateForTokenEdit = ${gate}`],
    };
  }

  if (action === 'reprint_bill') {
    if (!p.printAndReprint.reprintBill) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Bill Reprinting Blocked',
        explanation: `${user.fullName} cannot reprint Tax Invoices after initial printing.`,
        matchedRules: ['printAndReprint.reprintBill = false'],
      };
    }
    if (
      p.printAndReprint.maxReprintsPerBill >= 0 &&
      reprintAttemptCount > p.printAndReprint.maxReprintsPerBill
    ) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: `Reprint Limit Reached (${p.printAndReprint.maxReprintsPerBill} Max)`,
        explanation: `Attempt #${reprintAttemptCount} exceeds ${user.fullName}'s maximum allowed reprints per bill (${p.printAndReprint.maxReprintsPerBill}).`,
        matchedRules: [`maxReprintsPerBill = ${p.printAndReprint.maxReprintsPerBill}`],
      };
    }
    const shouldPrompt =
      p.printAndReprint.reprintPasswordPolicy !== 'none' &&
      (p.printAndReprint.reprintPromptRule === 'always' || reprintAttemptCount > 1);
    const gate = shouldPrompt ? p.printAndReprint.reprintPasswordPolicy : 'none';
    return {
      decision: gate === 'none' ? 'ALLOWED' : 'AUTH_REQUIRED',
      authGate: gate,
      headline:
        gate === 'none'
          ? `Reprint #${reprintAttemptCount} Allowed Without Password`
          : `Reprint #${reprintAttemptCount} Requires ${AUTH_GATE_LABELS[gate]}`,
      explanation: `${
        gate === 'none'
          ? `Reprint permitted (${
              p.printAndReprint.reprintPromptRule === 'after_first' &&
              p.printAndReprint.reprintPasswordPolicy !== 'none'
                ? '1st reprint free before prompt'
                : 'no password policy'
            }).`
          : `Client POS prompts for ${AUTH_GATE_LABELS[gate]} before printing receipt copy #${reprintAttemptCount}.`
      }${
        p.printAndReprint.forceDuplicateWatermark
          ? ' Receipt will carry "DUPLICATE COPY" watermark.'
          : ''
      }`,
      matchedRules: [
        `reprintPasswordPolicy = ${p.printAndReprint.reprintPasswordPolicy}`,
        `reprintPromptRule = ${p.printAndReprint.reprintPromptRule}`,
        `forceDuplicateWatermark = ${p.printAndReprint.forceDuplicateWatermark}`,
      ],
    };
  }

  if (action === 'change_payment_after_print') {
    if (!p.paymentControl.changePaymentAfterPrint) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Change Payment After Bill Print Blocked',
        explanation: `${user.fullName} cannot alter payment methods (Cash / Card / UPI / Split) once the bill is printed.`,
        matchedRules: ['paymentControl.changePaymentAfterPrint = false'],
      };
    }
    if (billState === 'completed_paid' && !p.paymentControl.changePaymentAfterPaid) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Paid Bill Payment Mode Locked',
        explanation: `${user.fullName} can only change payment options on unpaid Printed bills; settled bills are locked.`,
        matchedRules: ['paymentControl.changePaymentAfterPaid = false'],
      };
    }
    if (
      p.paymentControl.changePaymentWindowMinutes > 0 &&
      minutesSincePrint > p.paymentControl.changePaymentWindowMinutes
    ) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Payment Change Window Expired',
        explanation: `Bill was printed ${minutesSincePrint}m ago, exceeding the ${p.paymentControl.changePaymentWindowMinutes}m payment change window.`,
        matchedRules: [
          `changePaymentWindowMinutes = ${p.paymentControl.changePaymentWindowMinutes}m`,
        ],
      };
    }
    const gate = p.paymentControl.changePaymentAuthGate;
    return {
      decision: gate === 'none' ? 'ALLOWED' : 'AUTH_REQUIRED',
      authGate: gate,
      headline:
        gate === 'none'
          ? 'Post-Print Payment Change Allowed'
          : `Payment Change Requires ${AUTH_GATE_LABELS[gate]}`,
      explanation: `${
        gate === 'none'
          ? 'Operator can update Cash/Card/UPI/Split payment in Settle Bill modal.'
          : `Client POS requires ${AUTH_GATE_LABELS[gate]} before updating payment options on printed bill.`
      }`,
      matchedRules: [
        'changePaymentAfterPrint = true',
        `changePaymentAuthGate = ${gate}`,
      ],
    };
  }

  if (action === 'apply_discount_15') {
    if (!p.billing.applyDiscount) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Bill Discounts Disabled',
        explanation: `${user.fullName} is not permitted to apply bill discounts.`,
        matchedRules: ['billing.applyDiscount = false'],
      };
    }
    if (15 <= p.billing.maxDiscountPercent) {
      return {
        decision: 'ALLOWED',
        authGate: 'none',
        headline: `15% Discount Allowed (Limit ${p.billing.maxDiscountPercent}%)`,
        explanation: `Requested 15% discount is within ${user.fullName}'s self-approved cap of ${p.billing.maxDiscountPercent}%.`,
        matchedRules: [`maxDiscountPercent = ${p.billing.maxDiscountPercent}%`],
      };
    }
    const gate = p.billing.overLimitDiscountGate;
    if (gate === 'none') {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: `15% Exceeds Hard Cap (${p.billing.maxDiscountPercent}%)`,
        explanation: `Requested 15% exceeds max ${p.billing.maxDiscountPercent}% and no override gate is configured.`,
        matchedRules: [
          `maxDiscountPercent = ${p.billing.maxDiscountPercent}%`,
          'overLimitDiscountGate = none',
        ],
      };
    }
    return {
      decision: 'AUTH_REQUIRED',
      authGate: gate,
      headline: `15% Exceeds ${p.billing.maxDiscountPercent}% Cap — Needs ${AUTH_GATE_LABELS[gate]}`,
      explanation: `Client POS prompts for ${AUTH_GATE_LABELS[gate]} when discount exceeds ${p.billing.maxDiscountPercent}%.`,
      matchedRules: [
        `maxDiscountPercent = ${p.billing.maxDiscountPercent}%`,
        `overLimitDiscountGate = ${gate}`,
      ],
    };
  }

  if (action === 'process_refund') {
    if (!p.paymentControl.processRefund) {
      return {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Refund Processing Blocked',
        explanation: `${user.fullName} cannot issue bill refunds or return credits.`,
        matchedRules: ['paymentControl.processRefund = false'],
      };
    }
    const gate = p.paymentControl.refundAuthGate;
    return {
      decision: gate === 'none' ? 'ALLOWED' : 'AUTH_REQUIRED',
      authGate: gate,
      headline:
        gate === 'none'
          ? 'Refund Processing Allowed'
          : `Refund Requires ${AUTH_GATE_LABELS[gate]}`,
      explanation: `${
        gate === 'none'
          ? 'Direct refund allowed.'
          : `Requires ${AUTH_GATE_LABELS[gate]} authorization.`
      }`,
      matchedRules: ['processRefund = true', `refundAuthGate = ${gate}`],
    };
  }

  return p.clientAndStoreOps.openCashDrawerAndCashFlow
    ? {
        decision: 'ALLOWED',
        authGate: 'none',
        headline: 'Cash Drawer & Petty Cash Allowed',
        explanation: `${user.fullName} can open the drawer and log Expense / Withdrawal / Cash Top-Up entries.`,
        matchedRules: ['clientAndStoreOps.openCashDrawerAndCashFlow = true'],
      }
    : {
        decision: 'DENIED',
        authGate: 'none',
        headline: 'Cash Drawer & Petty Cash Blocked',
        explanation: `${user.fullName} cannot open the cash drawer manually or post Cash Flow entries.`,
        matchedRules: ['clientAndStoreOps.openCashDrawerAndCashFlow = false'],
      };
}
