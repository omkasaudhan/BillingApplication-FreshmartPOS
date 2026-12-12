package com.freshmart.pos.controller;

import com.freshmart.pos.dto.ProductRequest;
import com.freshmart.pos.dto.StockAdjustRequest;
import com.freshmart.pos.entity.Product;
import com.freshmart.pos.service.ProductService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for grocery catalog browsing, barcode scanning, and inventory control.
 */
@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<Product> listProducts(
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "false") boolean lowStockOnly
    ) {
        return productService.listProducts(category, q, lowStockOnly);
    }

    @GetMapping("/barcode/{barcode}")
    public Product getByBarcode(@PathVariable String barcode) {
        return productService.findByBarcode(barcode);
    }

    @PostMapping
    public ResponseEntity<Product> createProduct(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.createProduct(request));
    }

    @PatchMapping("/{id}/toggle")
    public Product toggleAvailability(@PathVariable String id) {
        return productService.toggleAvailability(id);
    }

    @PatchMapping("/{id}/stock")
    public Product adjustStock(@PathVariable String id, @Valid @RequestBody StockAdjustRequest request) {
        return productService.adjustStock(id, request.delta());
    }
}
