package com.freshmart.pos.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

/**
 * Grocery catalog product tracked for POS billing and inventory management.
 */
@Entity
@Table(name = "products")
public class Product {

    @Id
    @Column(length = 32)
    private String id;

    @NotBlank
    @Column(nullable = false, length = 150)
    private String name;

    @NotBlank
    @Column(nullable = false, length = 80)
    private String category;

    @NotBlank
    @Column(nullable = false, length = 40)
    private String unit;

    @NotNull
    @DecimalMin("0.00")
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;

    @DecimalMin("0.00")
    @Column(precision = 10, scale = 2)
    private BigDecimal mrp;

    @NotNull
    @Min(0)
    @Max(28)
    @Column(name = "gst_rate", nullable = false)
    private Integer gstRate = 0;

    @NotBlank
    @Column(nullable = false, unique = true, length = 64)
    private String barcode;

    @NotNull
    @DecimalMin("0.00")
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal stock = BigDecimal.ZERO;

    @NotNull
    @DecimalMin("0.00")
    @Column(name = "min_stock", nullable = false, precision = 10, scale = 2)
    private BigDecimal minStock = new BigDecimal("8.00");

    @Column(nullable = false)
    private boolean available = true;

    @Column(name = "is_weighted", nullable = false)
    private boolean weighted = false;

    @Version
    private Long version;

    public Product() {
    }

    @PrePersist
    void ensureId() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "PR" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
        if (this.mrp == null) {
            this.mrp = this.price;
        }
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public BigDecimal getMrp() {
        return mrp;
    }

    public void setMrp(BigDecimal mrp) {
        this.mrp = mrp;
    }

    public Integer getGstRate() {
        return gstRate;
    }

    public void setGstRate(Integer gstRate) {
        this.gstRate = gstRate;
    }

    public String getBarcode() {
        return barcode;
    }

    public void setBarcode(String barcode) {
        this.barcode = barcode;
    }

    public BigDecimal getStock() {
        return stock;
    }

    public void setStock(BigDecimal stock) {
        this.stock = stock;
    }

    public BigDecimal getMinStock() {
        return minStock;
    }

    public void setMinStock(BigDecimal minStock) {
        this.minStock = minStock;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    @JsonProperty("isWeighted")
    public boolean isWeighted() {
        return weighted;
    }

    @JsonProperty("isWeighted")
    public void setWeighted(boolean weighted) {
        this.weighted = weighted;
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }
}
