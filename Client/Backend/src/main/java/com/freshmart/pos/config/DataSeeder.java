package com.freshmart.pos.config;

import com.freshmart.pos.entity.BillOrder;
import com.freshmart.pos.entity.BillOrderItem;
import com.freshmart.pos.entity.BillingCounter;
import com.freshmart.pos.entity.CashFlowEntry;
import com.freshmart.pos.entity.Customer;
import com.freshmart.pos.entity.Product;
import com.freshmart.pos.entity.StoreSettings;
import com.freshmart.pos.repository.BillOrderRepository;
import com.freshmart.pos.repository.BillingCounterRepository;
import com.freshmart.pos.repository.CashFlowEntryRepository;
import com.freshmart.pos.repository.CustomerRepository;
import com.freshmart.pos.repository.ProductRepository;
import com.freshmart.pos.repository.StoreSettingsRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Populates initial store settings, grocery catalog, counters, customers,
 * sample orders, and cash drawer entries when tables are empty.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final BillingCounterRepository counterRepository;
    private final BillOrderRepository orderRepository;
    private final CashFlowEntryRepository cashFlowRepository;
    private final StoreSettingsRepository settingsRepository;

    public DataSeeder(
        ProductRepository productRepository,
        CustomerRepository customerRepository,
        BillingCounterRepository counterRepository,
        BillOrderRepository orderRepository,
        CashFlowEntryRepository cashFlowRepository,
        StoreSettingsRepository settingsRepository
    ) {
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.counterRepository = counterRepository;
        this.orderRepository = orderRepository;
        this.cashFlowRepository = cashFlowRepository;
        this.settingsRepository = settingsRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedSettings();
        List<Product> products = seedProducts();
        List<Customer> customers = seedCustomers();
        List<BillingCounter> counters = seedCounters();
        seedOrders(products, customers, counters);
        seedCashFlow();
    }

    private void seedSettings() {
        if (settingsRepository.count() == 0) {
            settingsRepository.save(new StoreSettings());
        }
    }

    private List<Product> seedProducts() {
        if (productRepository.count() > 0) {
            return productRepository.findAll();
        }
        List<Product> products = List.of(
            // Fresh Produce
            product("FP01", "Red Tomatoes", "Fresh Produce", "1 kg", 42, 48, 0, "100101", 68, 15, true),
            product("FP02", "Red Onions", "Fresh Produce", "1 kg", 38, 45, 0, "100102", 120, 25, true),
            product("FP03", "Farm Potatoes", "Fresh Produce", "1 kg", 30, 35, 0, "100103", 145, 30, true),
            product("FP04", "Royal Gala Apples", "Fresh Produce", "1 kg", 185, 210, 0, "100104", 34, 10, true),
            product("FP05", "Robusta Bananas", "Fresh Produce", "1 doz", 60, 70, 0, "100105", 40, 12, false),
            product("FP06", "Fresh Coriander", "Fresh Produce", "100 g", 15, 20, 0, "100106", 8, 15, false),
            product("FP07", "Green Capsicum", "Fresh Produce", "500 g", 45, 55, 0, "100107", 26, 10, false),
            product("FP08", "Baby Spinach", "Fresh Produce", "250 g", 28, 35, 0, "100108", 19, 10, false),
            product("FP09", "Fresh Lemons", "Fresh Produce", "250 g", 32, 40, 0, "100109", 30, 10, false),
            product("FP10", "Nagpur Oranges", "Fresh Produce", "1 kg", 95, 110, 0, "100110", 22, 8, true),
            product("FP11", "English Cucumber", "Fresh Produce", "500 g", 34, 40, 0, "100111", 28, 8, false),
            product("FP12", "Sweet Corn Pack", "Fresh Produce", "2 pcs", 50, 60, 0, "100112", 14, 8, false),

            // Dairy & Eggs
            product("DE01", "Full Cream Milk", "Dairy & Eggs", "1 L", 66, 68, 0, "200101", 54, 20, false),
            product("DE02", "Toned Milk Pouch", "Dairy & Eggs", "500 ml", 27, 28, 0, "200102", 90, 25, false),
            product("DE03", "Fresh Paneer", "Dairy & Eggs", "200 g", 92, 98, 5, "200103", 18, 10, false),
            product("DE04", "Salted Butter", "Dairy & Eggs", "500 g", 275, 285, 12, "200104", 25, 8, false),
            product("DE05", "Farm Fresh Eggs", "Dairy & Eggs", "12 pcs", 96, 108, 0, "200105", 36, 10, false),
            product("DE06", "Classic Dahi Cup", "Dairy & Eggs", "400 g", 45, 50, 5, "200106", 32, 12, false),
            product("DE07", "Cheddar Cheese Slices", "Dairy & Eggs", "200 g", 145, 160, 12, "200107", 16, 6, false),
            product("DE08", "Pure Cow Ghee", "Dairy & Eggs", "500 ml", 345, 375, 12, "200108", 21, 6, false),

            // Bakery & Bread
            product("BB01", "Whole Wheat Bread", "Bakery & Bread", "400 g", 50, 55, 0, "300101", 24, 8, false),
            product("BB02", "Multigrain Loaf", "Bakery & Bread", "400 g", 65, 70, 0, "300102", 14, 6, false),
            product("BB03", "Pav Buns Pack", "Bakery & Bread", "6 pcs", 35, 40, 0, "300103", 22, 8, false),
            product("BB04", "Milk Rusk Toast", "Bakery & Bread", "300 g", 55, 60, 5, "300104", 30, 10, false),
            product("BB05", "Butter Croissant", "Bakery & Bread", "2 pcs", 85, 95, 18, "300105", 9, 5, false),
            product("BB06", "Choco Muffin Pack", "Bakery & Bread", "4 pcs", 110, 120, 18, "300106", 12, 5, false),

            // Staples & Grains
            product("SG01", "Chakki Fresh Atta", "Staples & Grains", "5 kg", 245, 275, 5, "400101", 42, 10, false),
            product("SG02", "Basmati Rice Gold", "Staples & Grains", "5 kg", 540, 620, 5, "400102", 28, 8, false),
            product("SG03", "Toor Dal Premium", "Staples & Grains", "1 kg", 168, 185, 0, "400103", 35, 10, true),
            product("SG04", "Moong Dal Yellow", "Staples & Grains", "1 kg", 142, 160, 0, "400104", 27, 10, true),
            product("SG05", "Kabuli Chana", "Staples & Grains", "1 kg", 158, 175, 0, "400105", 19, 8, true),
            product("SG06", "Refined Sugar", "Staples & Grains", "1 kg", 48, 54, 5, "400106", 64, 15, true),
            product("SG07", "Iodized Table Salt", "Staples & Grains", "1 kg", 26, 28, 0, "400107", 80, 20, false),
            product("SG08", "Thick Poha Flakes", "Staples & Grains", "500 g", 42, 48, 5, "400108", 31, 10, false),
            product("SG09", "Roasted Sooji", "Staples & Grains", "500 g", 36, 42, 5, "400109", 24, 10, false),
            product("SG10", "Chana Besan", "Staples & Grains", "1 kg", 105, 120, 5, "400110", 29, 10, false),

            // Oils & Spices
            product("OS01", "Sunflower Oil", "Oils & Spices", "1 L", 148, 165, 5, "500101", 46, 12, false),
            product("OS02", "Kachi Ghani Mustard Oil", "Oils & Spices", "1 L", 165, 185, 5, "500102", 38, 10, false),
            product("OS03", "Turmeric Powder", "Oils & Spices", "200 g", 62, 72, 5, "500103", 41, 10, false),
            product("OS04", "Kashmiri Chilli Powder", "Oils & Spices", "200 g", 98, 112, 5, "500104", 25, 8, false),
            product("OS05", "Cumin Seeds (Jeera)", "Oils & Spices", "200 g", 118, 135, 5, "500105", 22, 8, false),
            product("OS06", "Garam Masala", "Oils & Spices", "100 g", 82, 90, 5, "500106", 30, 8, false),
            product("OS07", "Extra Virgin Olive Oil", "Oils & Spices", "500 ml", 590, 650, 5, "500107", 7, 8, false),

            // Beverages
            product("BV01", "Assam Gold Tea", "Beverages", "500 g", 240, 265, 5, "600101", 33, 10, false),
            product("BV02", "Classic Instant Coffee", "Beverages", "100 g", 295, 320, 18, "600102", 22, 8, false),
            product("BV03", "Mixed Fruit Juice", "Beverages", "1 L", 115, 130, 12, "600103", 34, 10, false),
            product("BV04", "Sparkling Cola Bottle", "Beverages", "1.25 L", 65, 70, 18, "600104", 48, 12, false),
            product("BV05", "Mineral Water Case", "Beverages", "1 L", 20, 20, 18, "600105", 120, 30, false),
            product("BV06", "Green Tea Bags", "Beverages", "25 bags", 155, 170, 5, "600106", 18, 6, false),

            // Snacks & Biscuits
            product("SN01", "Salted Potato Chips", "Snacks & Biscuits", "90 g", 45, 50, 12, "700101", 52, 15, false),
            product("SN02", "Butter Cookies Tin", "Snacks & Biscuits", "300 g", 110, 125, 18, "700102", 26, 8, false),
            product("SN03", "Digestive Wheat Biscuits", "Snacks & Biscuits", "400 g", 92, 99, 18, "700103", 30, 10, false),
            product("SN04", "Aloo Bhujia Sev", "Snacks & Biscuits", "400 g", 105, 115, 12, "700104", 37, 10, false),
            product("SN05", "Roasted Peanuts", "Snacks & Biscuits", "200 g", 58, 65, 12, "700105", 28, 8, false),
            product("SN06", "Dark Choco Bar", "Snacks & Biscuits", "100 g", 125, 140, 18, "700106", 19, 6, false),

            // Packaged Foods
            product("PF01", "Masala Instant Noodles", "Packaged Foods", "420 g", 84, 90, 18, "800101", 65, 15, false),
            product("PF02", "Tomato Ketchup Bottle", "Packaged Foods", "950 g", 135, 155, 12, "800102", 27, 8, false),
            product("PF03", "Rolled Oats Jar", "Packaged Foods", "1 kg", 195, 225, 5, "800103", 21, 8, false),
            product("PF04", "Creamy Peanut Butter", "Packaged Foods", "510 g", 215, 249, 12, "800104", 15, 6, false),
            product("PF05", "Penne Pasta Pack", "Packaged Foods", "500 g", 115, 130, 12, "800105", 20, 6, false),
            product("PF06", "Mixed Fruit Jam", "Packaged Foods", "500 g", 148, 165, 12, "800106", 18, 6, false),

            // Personal Care
            product("PC01", "Herbal Bath Soap (4x)", "Personal Care", "4x100 g", 144, 160, 18, "900101", 40, 10, false),
            product("PC02", "Daily Care Shampoo", "Personal Care", "340 ml", 245, 280, 18, "900102", 24, 8, false),
            product("PC03", "Mint Gel Toothpaste", "Personal Care", "150 g", 105, 115, 18, "900103", 36, 10, false),
            product("PC04", "Gentle Handwash Refill", "Personal Care", "750 ml", 118, 135, 18, "900104", 22, 8, false),

            // Household Care
            product("HC01", "Matic Detergent Powder", "Household Care", "2 kg", 380, 425, 18, "910101", 26, 8, false),
            product("HC02", "Lemon Dishwash Gel", "Household Care", "750 ml", 155, 175, 18, "910102", 31, 8, false),
            product("HC03", "Pine Floor Cleaner", "Household Care", "1 L", 175, 199, 18, "910103", 25, 8, false),
            product("HC04", "Kitchen Tissue Roll", "Household Care", "2 rolls", 120, 140, 12, "910104", 6, 10, false),

            // Frozen Foods
            product("FF01", "Frozen Green Peas", "Frozen Foods", "500 g", 95, 110, 5, "920101", 22, 8, false),
            product("FF02", "Crispy French Fries", "Frozen Foods", "425 g", 125, 140, 18, "920102", 18, 6, false),
            product("FF03", "Vanilla Ice Cream Tub", "Frozen Foods", "700 ml", 185, 210, 18, "920103", 14, 5, false),

            // Baby & Pet Care
            product("BP01", "Baby Diaper Pants (M)", "Baby & Pet Care", "32 pcs", 420, 479, 12, "930101", 16, 5, false),
            product("BP02", "Aloe Baby Wipes", "Baby & Pet Care", "72 pcs", 135, 160, 12, "930102", 24, 8, false)
        );
        return productRepository.saveAll(products);
    }

    private List<Customer> seedCustomers() {
        if (customerRepository.count() > 0) {
            return customerRepository.findAll();
        }
        return customerRepository.saveAll(List.of(
            customer("C01", "Walk-in Customer", "", 0, 0),
            customer("C02", "Ananya Sharma", "9811245670", 340, 0),
            customer("C03", "Rohan Verma", "9873411209", 185, 420),
            customer("C04", "Meera Kapoor", "9910567821", 520, 0),
            customer("C05", "Vikram Singh", "9711890234", 95, 180)
        ));
    }

    private List<BillingCounter> seedCounters() {
        if (counterRepository.count() > 0) {
            return counterRepository.findAll();
        }
        return counterRepository.saveAll(List.of(
            counter("Counter 1", "Main Checkout", "running", 347, 3, "Walk-In", "BL-1045"),
            counter("Counter 2", "Main Checkout", "blank", 0, 0, "Walk-In", null),
            counter("Counter 3", "Main Checkout", "printed", 355, 2, "Walk-In", "BL-1043"),
            counter("Counter 4", "Main Checkout", "blank", 0, 0, "Walk-In", null),
            counter("Counter 5", "Main Checkout", "held", 341, 2, "Walk-In", "BL-1046"),
            counter("Counter 6", "Main Checkout", "blank", 0, 0, "Walk-In", null),
            counter("Counter 7", "Main Checkout", "paid", 650, 3, "Walk-In", "BL-1041"),
            counter("Counter 8", "Main Checkout", "blank", 0, 0, "Walk-In", null),
            counter("Counter 9", "Main Checkout", "blank", 0, 0, "Walk-In", null),
            counter("Counter 10", "Main Checkout", "blank", 0, 0, "Walk-In", null),
            counter("Express 1", "Express & Online", "running", 305, 2, "Pick Up", "BL-1044"),
            counter("Express 2", "Express & Online", "blank", 0, 0, "Pick Up", null),
            counter("Pack Bay 1", "Express & Online", "held", 865, 3, "Delivery", "BL-1042"),
            counter("Pack Bay 2", "Express & Online", "blank", 0, 0, "Delivery", null),
            counter("Self Pay", "Express & Online", "blank", 0, 0, "Walk-In", null)
        ));
    }

    private void seedOrders(
        List<Product> products,
        List<Customer> customers,
        List<BillingCounter> counters
    ) {
        Map<String, Product> productMap = products.stream()
            .collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<String, Customer> customerMap = customers.stream()
            .collect(Collectors.toMap(Customer::getId, Function.identity()));
        Map<String, BillingCounter> counterMap = counters.stream()
            .collect(Collectors.toMap(BillingCounter::getName, Function.identity()));

        LocalDateTime baseTime = LocalDateTime.of(2026, 12, 11, 14, 18);

        if (orderRepository.count() == 0) {
            BillOrder o1 = buildOrder(
                "BL-1041", "TK-41", baseTime,
                counterMap.get("Counter 7"), "Walk-In",
                customerMap.get("C02"), "UPI", true, "Completed",
                642, 20, 28, 650
            );
            o1.addItem(line(productMap.get("SG02"), 1));
            o1.addItem(line(productMap.get("FP01"), 1));
            o1.addItem(line(productMap.get("FP05"), 1));

            BillOrder o2 = buildOrder(
                "BL-1042", "TK-42", baseTime.plusMinutes(7),
                counterMap.get("Pack Bay 1"), "Delivery",
                customerMap.get("C04"), "Card", true, "Dispatched",
                816, 0, 49, 865
            );
            o2.addItem(line(productMap.get("OS01"), 2));
            o2.addItem(line(productMap.get("DE01"), 2));
            o2.addItem(line(productMap.get("HC01"), 1));

            BillOrder o3 = buildOrder(
                "BL-1043", "TK-43", baseTime.plusMinutes(11),
                counterMap.get("Counter 3"), "Walk-In",
                customerMap.get("C01"), "Cash", false, "Printed",
                341, 0, 14, 355
            );
            o3.addItem(line(productMap.get("SG01"), 1));
            o3.addItem(line(productMap.get("DE05"), 1));

            BillOrder o4 = buildOrder(
                "BL-1044", "TK-44", baseTime.plusMinutes(13),
                counterMap.get("Express 1"), "Pick Up",
                customerMap.get("C03"), "Not Paid", false, "Token Issued",
                290, 0, 15, 305
            );
            o4.addItem(line(productMap.get("BV01"), 1));
            o4.addItem(line(productMap.get("BB01"), 1));

            orderRepository.saveAll(List.of(o1, o2, o3, o4));
        }

        if (orderRepository.findByBillNoIgnoreCase("BL-1045").isEmpty()) {
            BillOrder o5 = buildOrder(
                "BL-1045", "TK-45", baseTime.plusMinutes(15),
                counterMap.get("Counter 1"), "Walk-In",
                customerMap.get("C01"), "Cash", false, "Token Issued",
                342, 0, 5, 347
            );
            o5.addItem(line(productMap.get("FP04"), 1));
            o5.addItem(line(productMap.get("DE03"), 1));
            o5.addItem(line(productMap.get("BB02"), 1));
            orderRepository.save(o5);
        }

        if (orderRepository.findByBillNoIgnoreCase("BL-1046").isEmpty()) {
            BillOrder o6 = buildOrder(
                "BL-1046", "TK-46", baseTime.plusMinutes(17),
                counterMap.get("Counter 5"), "Walk-In",
                customerMap.get("C05"), "Not Paid", false, "Hold",
                333, 0, 8, 341
            );
            o6.addItem(line(productMap.get("OS02"), 1));
            o6.addItem(line(productMap.get("SG03"), 1));
            orderRepository.save(o6);
        }

        syncCounterOrderLink(counterMap.get("Counter 1"), "BL-1045", "running", 347, 3, "Walk-In");
        syncCounterOrderLink(counterMap.get("Counter 3"), "BL-1043", "printed", 355, 2, "Walk-In");
        syncCounterOrderLink(counterMap.get("Counter 5"), "BL-1046", "held", 341, 2, "Walk-In");
        syncCounterOrderLink(counterMap.get("Counter 7"), "BL-1041", "paid", 650, 3, "Walk-In");
        syncCounterOrderLink(counterMap.get("Express 1"), "BL-1044", "running", 305, 2, "Pick Up");
        syncCounterOrderLink(counterMap.get("Pack Bay 1"), "BL-1042", "held", 865, 3, "Delivery");

        seedHistoricalSalesOrders(productMap, customerMap);
    }

    private void seedHistoricalSalesOrders(
        Map<String, Product> productMap,
        Map<String, Customer> customerMap
    ) {
        seedCompletedOrder("BL-0961", "TK-61", LocalDateTime.of(2025, 9, 22, 11, 20), "Counter 2", "Walk-In",
            customerMap.get("C02"), "Cash", 0, List.of(line(productMap.get("SG02"), 1), line(productMap.get("OS01"), 2), line(productMap.get("DE01"), 2)));
        seedCompletedOrder("BL-0962", "TK-62", LocalDateTime.of(2025, 11, 15, 16, 45), "Counter 4", "Delivery",
            customerMap.get("C04"), "Credit Card", 50, List.of(line(productMap.get("OS07"), 1), line(productMap.get("HC01"), 1), line(productMap.get("FF03"), 1)));
        seedCompletedOrder("BL-0963", "TK-63", LocalDateTime.of(2025, 12, 10, 18, 10), "Counter 1", "Walk-In",
            customerMap.get("C03"), "UPI", 25, List.of(line(productMap.get("BV02"), 1), line(productMap.get("DE08"), 1), line(productMap.get("SG01"), 2)));

        seedCompletedOrder("BL-0964", "TK-64", LocalDateTime.of(2026, 10, 8, 12, 15), "Counter 6", "Walk-In",
            customerMap.get("C01"), "Cash", 0, List.of(line(productMap.get("SG01"), 2), line(productMap.get("FP04"), 1), line(productMap.get("PF01"), 2)));
        seedCompletedOrder("BL-0965", "TK-65", LocalDateTime.of(2026, 10, 21, 19, 5), "Express 2", "Pick Up",
            customerMap.get("C02"), "UPI", 30, List.of(line(productMap.get("PC02"), 1), line(productMap.get("BP01"), 1), line(productMap.get("DE04"), 1)));

        seedCompletedOrder("BL-0966", "TK-66", LocalDateTime.of(2026, 11, 4, 10, 40), "Counter 2", "Walk-In",
            customerMap.get("C05"), "Cash", 0, List.of(line(productMap.get("FP01"), 2), line(productMap.get("DE01"), 3), line(productMap.get("BB01"), 2)));
        seedCompletedOrder("BL-0967", "TK-67", LocalDateTime.of(2026, 11, 12, 15, 25), "Pack Bay 2", "Delivery",
            customerMap.get("C04"), "Credit Card", 40, List.of(line(productMap.get("SG02"), 2), line(productMap.get("OS07"), 1)));
        seedCompletedOrder("BL-0968", "TK-68", LocalDateTime.of(2026, 11, 19, 17, 50), "Counter 4", "Walk-In",
            customerMap.get("C01"), "Part Payment", 0, List.of(line(productMap.get("HC01"), 2), line(productMap.get("PC01"), 2), line(productMap.get("SN02"), 2)));
        seedCompletedOrder("BL-0969", "TK-69", LocalDateTime.of(2026, 11, 26, 20, 12), "Counter 8", "Walk-In",
            customerMap.get("C03"), "UPI", 15, List.of(line(productMap.get("PF03"), 2), line(productMap.get("BV01"), 1), line(productMap.get("DE03"), 2)));

        seedCompletedOrder("BL-0970", "TK-70", LocalDateTime.of(2026, 12, 1, 11, 10), "Counter 2", "Walk-In",
            customerMap.get("C01"), "Cash", 0, List.of(line(productMap.get("SG01"), 1), line(productMap.get("DE01"), 2), line(productMap.get("FP04"), 1)));
        seedCompletedOrder("BL-0971", "TK-71", LocalDateTime.of(2026, 12, 3, 14, 30), "Counter 4", "Delivery",
            customerMap.get("C02"), "UPI", 20, List.of(line(productMap.get("SG02"), 1), line(productMap.get("DE08"), 1), line(productMap.get("BV02"), 1)));
        seedCompletedOrder("BL-0972", "TK-72", LocalDateTime.of(2026, 12, 5, 17, 40), "Counter 6", "Walk-In",
            customerMap.get("C04"), "Credit Card", 50, List.of(line(productMap.get("OS07"), 1), line(productMap.get("BP01"), 1), line(productMap.get("FF03"), 1)));
        seedCompletedOrder("BL-0973", "TK-73", LocalDateTime.of(2026, 12, 7, 13, 15), "Express 2", "Pick Up",
            customerMap.get("C03"), "UPI", 0, List.of(line(productMap.get("BV01"), 2), line(productMap.get("PF01"), 2), line(productMap.get("SN02"), 1)));
        seedCompletedOrder("BL-0974", "TK-74", LocalDateTime.of(2026, 12, 8, 19, 22), "Counter 8", "Walk-In",
            customerMap.get("C05"), "Part Payment", 25, List.of(line(productMap.get("HC01"), 1), line(productMap.get("DE04"), 1), line(productMap.get("SG01"), 1)));
        seedCompletedOrder("BL-0975", "TK-75", LocalDateTime.of(2026, 12, 10, 12, 5), "Counter 2", "Walk-In",
            customerMap.get("C02"), "Cash", 0, List.of(line(productMap.get("PC02"), 1), line(productMap.get("PF03"), 1), line(productMap.get("DE01"), 2)));
        seedCompletedOrder("BL-0976", "TK-76", LocalDateTime.of(2026, 12, 10, 18, 45), "Counter 9", "Delivery",
            customerMap.get("C04"), "Credit Card", 35, List.of(line(productMap.get("SG02"), 1), line(productMap.get("OS01"), 2), line(productMap.get("DE08"), 1)));
    }

    private void seedCompletedOrder(
        String billNo,
        String tokenNo,
        LocalDateTime createdAt,
        String counterName,
        String mode,
        Customer customer,
        String paymentMethod,
        int discountInt,
        List<BillOrderItem> items
    ) {
        if (orderRepository.findByBillNoIgnoreCase(billNo).isPresent()) {
            return;
        }
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal gstTotal = BigDecimal.ZERO;
        for (BillOrderItem item : items) {
            if (item.getProduct() == null) {
                continue;
            }
            BigDecimal lineSub = item.getPrice().multiply(item.getQty());
            BigDecimal lineGst = lineSub.multiply(BigDecimal.valueOf(item.getGstRate()))
                .divide(BigDecimal.valueOf(100), 4, java.math.RoundingMode.HALF_UP);
            subtotal = subtotal.add(lineSub);
            gstTotal = gstTotal.add(lineGst);
        }
        BigDecimal discount = BigDecimal.valueOf(discountInt).min(subtotal);
        BigDecimal total = subtotal.subtract(discount).add(gstTotal)
            .max(BigDecimal.ZERO)
            .setScale(0, java.math.RoundingMode.HALF_UP)
            .setScale(2, java.math.RoundingMode.HALF_UP);

        BillOrder order = new BillOrder();
        order.setBillNo(billNo);
        order.setTokenNo(tokenNo);
        order.setCreatedAt(createdAt);
        order.setCounter(null);
        order.setCounterName(counterName);
        order.setMode(mode);
        order.setCustomer(customer);
        order.setCustomerName(customer != null ? customer.getName() : "Walk-in Customer");
        order.setCustomerPhone(customer != null ? customer.getPhone() : "");
        order.setPaymentMethod(paymentMethod);
        order.setPaid(true);
        order.setStatus("Completed");
        order.setSubtotal(subtotal.setScale(2, java.math.RoundingMode.HALF_UP));
        order.setDiscount(discount.setScale(2, java.math.RoundingMode.HALF_UP));
        order.setGstTotal(gstTotal.setScale(2, java.math.RoundingMode.HALF_UP));
        order.setTotal(total);
        order.setPaidAmount(total);
        order.setDueAmount(BigDecimal.ZERO);
        if ("Part Payment".equals(paymentMethod)) {
            BigDecimal cashPart = total.divideToIntegralValue(BigDecimal.valueOf(2));
            BigDecimal cardPart = total.subtract(cashPart);
            order.setSplitCash(cashPart);
            order.setSplitCard(cardPart);
            order.setSplitUpi(BigDecimal.ZERO);
        }
        for (BillOrderItem item : items) {
            if (item.getProduct() != null) {
                order.addItem(item);
            }
        }
        orderRepository.save(order);
    }

    private void syncCounterOrderLink(
        BillingCounter counter, String billNo, String status, int amount, int itemsCount, String mode
    ) {
        if (counter == null || counter.getActiveBillNo() != null) {
            return;
        }
        orderRepository.findByBillNoIgnoreCase(billNo).ifPresent(order -> {
            if ("BL-1041".equals(billNo) && !"Counter 7".equals(order.getCounterName())) {
                order.setCounter(counter);
                order.setCounterName(counter.getName());
                orderRepository.save(order);
            }
            if ("BL-1044".equals(billNo) && "Hold".equalsIgnoreCase(order.getStatus())) {
                order.setStatus("Token Issued");
                orderRepository.save(order);
            }
            counter.setActiveBillNo(billNo);
            counter.setStatus(status);
            counter.setAmount(BigDecimal.valueOf(amount));
            counter.setItemsCount(itemsCount);
            counter.setMode(mode);
            counterRepository.save(counter);
        });
    }

    private void seedCashFlow() {
        if (cashFlowRepository.count() > 0) {
            return;
        }
        cashFlowRepository.saveAll(List.of(
            cashEntry("Opening Float", 5000, "Morning shift drawer"),
            cashEntry("Expense", -350, "Packing carry bags refill"),
            cashEntry("Cash Top-Up", 2000, "Change notes added")
        ));
    }

    private Product product(
        String id, String name, String category, String unit,
        int price, int mrp, int gstRate, String barcode,
        int stock, int minStock, boolean weighted
    ) {
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setCategory(category);
        p.setUnit(unit);
        p.setPrice(BigDecimal.valueOf(price));
        p.setMrp(BigDecimal.valueOf(mrp));
        p.setGstRate(gstRate);
        p.setBarcode(barcode);
        p.setStock(BigDecimal.valueOf(stock));
        p.setMinStock(BigDecimal.valueOf(minStock));
        p.setAvailable(true);
        p.setWeighted(weighted);
        return p;
    }

    private Customer customer(String id, String name, String phone, int points, int due) {
        Customer c = new Customer();
        c.setId(id);
        c.setName(name);
        c.setPhone(phone);
        c.setLoyaltyPoints(points);
        c.setDueAmount(BigDecimal.valueOf(due));
        return c;
    }

    private BillingCounter counter(
        String name, String section, String status, int amount, int itemsCount, String mode, String activeBillNo
    ) {
        BillingCounter c = new BillingCounter();
        c.setName(name);
        c.setSection(section);
        c.setStatus(status);
        c.setAmount(BigDecimal.valueOf(amount));
        c.setItemsCount(itemsCount);
        c.setMode(mode);
        c.setActiveBillNo(activeBillNo);
        return c;
    }

    private BillOrder buildOrder(
        String billNo, String tokenNo, LocalDateTime createdAt,
        BillingCounter counter, String mode, Customer customer,
        String paymentMethod, boolean paid, String status,
        int subtotal, int discount, int gstTotal, int total
    ) {
        BillOrder order = new BillOrder();
        order.setBillNo(billNo);
        order.setTokenNo(tokenNo);
        order.setCreatedAt(createdAt);
        order.setCounter(counter);
        order.setCounterName(counter != null ? counter.getName() : "Counter 1");
        order.setMode(mode);
        order.setCustomer(customer);
        order.setCustomerName(customer != null ? customer.getName() : "Walk-in Customer");
        order.setCustomerPhone(customer != null ? customer.getPhone() : "");
        order.setPaymentMethod(paymentMethod);
        order.setPaid(paid);
        order.setStatus(status);
        order.setSubtotal(BigDecimal.valueOf(subtotal));
        order.setDiscount(BigDecimal.valueOf(discount));
        order.setGstTotal(BigDecimal.valueOf(gstTotal));
        order.setTotal(BigDecimal.valueOf(total));
        return order;
    }

    private BillOrderItem line(Product product, int qty) {
        BillOrderItem item = new BillOrderItem();
        item.setProduct(product);
        item.setProductCode(product.getId());
        item.setName(product.getName());
        item.setUnit(product.getUnit());
        item.setPrice(product.getPrice());
        item.setGstRate(product.getGstRate());
        item.setQty(BigDecimal.valueOf(qty));
        return item;
    }

    private CashFlowEntry cashEntry(String type, int amount, String note) {
        CashFlowEntry entry = new CashFlowEntry();
        entry.setType(type);
        entry.setAmount(BigDecimal.valueOf(amount));
        entry.setNote(note);
        return entry;
    }
}
