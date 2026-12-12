package com.freshmart.pos.repository;

import com.freshmart.pos.entity.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA repository for grocery catalog items and stock queries.
 */
public interface ProductRepository extends JpaRepository<Product, String> {

    Optional<Product> findByBarcodeIgnoreCase(String barcode);

    boolean existsByBarcodeIgnoreCase(String barcode);

    List<Product> findAllByOrderByCategoryAscNameAsc();

    List<Product> findByCategoryOrderByNameAsc(String category);

    @Query("SELECT p FROM Product p WHERE p.stock <= p.minStock ORDER BY p.stock ASC, p.name ASC")
    List<Product> findLowStockProducts();

    @Query("""
        SELECT p FROM Product p
        WHERE LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(p.barcode) LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(p.category) LIKE LOWER(CONCAT('%', :q, '%'))
        ORDER BY p.name ASC
        """)
    List<Product> searchProducts(@Param("q") String query);
}
