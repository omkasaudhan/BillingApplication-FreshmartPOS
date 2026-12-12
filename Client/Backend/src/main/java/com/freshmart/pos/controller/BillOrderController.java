package com.freshmart.pos.controller;

import com.freshmart.pos.dto.AdminIntegrationDtos.ReprintBillRequest;
import com.freshmart.pos.dto.AdminIntegrationDtos.ReprintBillResponse;
import com.freshmart.pos.dto.AdminIntegrationDtos.VoidBillRequest;
import com.freshmart.pos.dto.BillOrderResponse;
import com.freshmart.pos.dto.CreateOrderRequest;
import com.freshmart.pos.dto.SettleOrderRequest;
import com.freshmart.pos.dto.UpdateOrderDetailsRequest;
import com.freshmart.pos.service.BillOrderService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for creating bills, tokens, held bills, resuming carts, and settling payments.
 */
@RestController
@RequestMapping("/api/orders")
public class BillOrderController {

    private final BillOrderService billOrderService;

    public BillOrderController(BillOrderService billOrderService) {
        this.billOrderService = billOrderService;
    }

    @GetMapping
    public List<BillOrderResponse> listOrders(
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String mode,
        @RequestParam(required = false) String q
    ) {
        return billOrderService.listOrders(status, mode, q);
    }

    @GetMapping("/{billNo}")
    public BillOrderResponse getOrder(@PathVariable String billNo) {
        return billOrderService.getByBillNo(billNo);
    }

    @PostMapping
    public ResponseEntity<BillOrderResponse> createOrder(@Valid @RequestBody CreateOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billOrderService.createOrder(request));
    }

    @PutMapping("/{billNo}")
    public BillOrderResponse updateOrder(
        @PathVariable String billNo,
        @Valid @RequestBody CreateOrderRequest request
    ) {
        return billOrderService.updateOrder(billNo, request);
    }

    @PutMapping("/{billNo}/details")
    public BillOrderResponse updateOrderDetails(
        @PathVariable String billNo,
        @Valid @RequestBody UpdateOrderDetailsRequest request
    ) {
        return billOrderService.updateOrderDetails(billNo, request);
    }

    @PostMapping("/{billNo}/resume")
    public BillOrderResponse resumeHeldOrder(@PathVariable String billNo) {
        return billOrderService.resumeHeldOrder(billNo);
    }

    @PatchMapping("/{billNo}/pay")
    public BillOrderResponse markPaid(@PathVariable String billNo) {
        return billOrderService.markPaid(billNo);
    }

    @PostMapping("/{billNo}/settle")
    public BillOrderResponse settleOrder(
        @PathVariable String billNo,
        @Valid @RequestBody SettleOrderRequest request
    ) {
        return billOrderService.settleOrder(billNo, request);
    }

    @PostMapping("/{billNo}/reprint")
    public ReprintBillResponse reprintOrder(
        @PathVariable String billNo,
        @RequestBody(required = false) ReprintBillRequest request
    ) {
        return billOrderService.reprintOrder(billNo, request);
    }

    @PostMapping("/{billNo}/void")
    public BillOrderResponse voidOrder(
        @PathVariable String billNo,
        @RequestBody(required = false) VoidBillRequest request
    ) {
        return billOrderService.voidOrder(billNo, request);
    }
}
