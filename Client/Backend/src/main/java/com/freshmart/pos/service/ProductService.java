package com.freshmart.pos.service;

import com.freshmart.pos.dto.ProductRequest;
import com.freshmart.pos.entity.Product;
import com.freshmart.pos.exception.BusinessRuleException;
import com.freshmart.pos.exception.ResourceNotFoundException;
import com.freshmart.pos.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles grocery catalog lookup, availability toggles, and stock updates.
 */
@Service
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final AdminPolicyBridgeService adminPolicyBridge;

    public ProductService(
        ProductRepository productRepository,
        AdminPolicyBridgeService adminPolicyBridge
    ) {
        this.productRepository = productRepository;
        this.adminPolicyBridge = adminPolicyBridge;
    }

    public List<Product> listProducts(String category, String query, boolean lowStockOnly) {
        List<Product> results;
        if (query != null && !query.isBlank()) {
            results = productRepository.searchProducts(query.trim());
        } else if (lowStockOnly) {
            results = productRepository.findLowStockProducts();
        } else if (category != null && !category.isBlank() && !"All".equalsIgnoreCase(category)
                && !"All Items".equalsIgnoreCase(category)) {
            results = productRepository.findByCategoryOrderByNameAsc(category.trim());
        } else {
            results = productRepository.findAllByOrderByCategoryAscNameAsc();
        }

        if (lowStockOnly && query != null && !query.isBlank()) {
            return results.stream()
                .filter(p -> p.getStock().compareTo(p.getMinStock()) <= 0)
                .toList();
        }
        return results;
    }

    public Product findByBarcode(String barcode) {
        return productRepository.findByBarcodeIgnoreCase(barcode.trim())
            .orElseThrow(() -> new ResourceNotFoundException("No grocery item found for barcode: " + barcode));
    }

    @Transactional
    public Product createProduct(ProductRequest req) {
        adminPolicyBridge.enforceFromContextIfActive(
            null, null, "draft_cart", "adjust_inventory_stock", null, 0, null, null, null, req.name(), true
        );
        String barcode = (req.barcode() != null && !req.barcode().isBlank())
            ? req.barcode().trim()
            : generateUniqueBarcode();

        if (productRepository.existsByBarcodeIgnoreCase(barcode)) {
            throw new BusinessRuleException("Barcode already exists: " + barcode);
        }

        Product product = new Product();
        product.setName(req.name().trim());
        product.setCategory(req.category().trim());
        product.setUnit(req.unit().trim());
        product.setPrice(req.price());
        product.setMrp(req.mrp() != null ? req.mrp() : req.price());
        product.setGstRate(req.gstRate());
        product.setBarcode(barcode);
        product.setStock(req.stock());
        product.setMinStock(req.minStock() != null ? req.minStock() : new BigDecimal("8.00"));
        product.setAvailable(true);
        boolean weighted = req.isWeighted() != null
            ? req.isWeighted()
            : req.unit().toLowerCase().contains("kg");
        product.setWeighted(weighted);

        return productRepository.save(product);
    }

    @Transactional
    public Product toggleAvailability(String id) {
        adminPolicyBridge.enforceFromContextIfActive(
            null, null, "draft_cart", "toggle_item_availability", null, 0, null, null, null, id, true
        );
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        product.setAvailable(!product.isAvailable());
        return productRepository.save(product);
    }

    @Transactional
    public Product adjustStock(String id, BigDecimal delta) {
        adminPolicyBridge.enforceFromContextIfActive(
            null, null, "draft_cart", "adjust_inventory_stock", null, 0, null, null, null, id, true
        );
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        BigDecimal nextStock = product.getStock().add(delta).max(BigDecimal.ZERO);
        product.setStock(nextStock);
        return productRepository.save(product);
    }

    private String generateUniqueBarcode() {
        for (int i = 0; i < 10; i++) {
            String candidate = String.valueOf(ThreadLocalRandom.current().nextInt(100000, 999999));
            if (!productRepository.existsByBarcodeIgnoreCase(candidate)) {
                return candidate;
            }
        }
        return String.valueOf(System.currentTimeMillis()).substring(5);
    }
}
