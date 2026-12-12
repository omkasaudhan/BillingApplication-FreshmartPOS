package com.freshmart.pos.repository;

import com.freshmart.pos.entity.BillOrder;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA repository for bills, tokens, and held orders.
 */
public interface BillOrderRepository extends JpaRepository<BillOrder, Long> {

    @EntityGraph(attributePaths = {"items"})
    List<BillOrder> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"items"})
    Optional<BillOrder> findByBillNoIgnoreCase(String billNo);

    @EntityGraph(attributePaths = {"items"})
    Optional<BillOrder> findFirstByCounterNameIgnoreCaseOrderByCreatedAtDesc(String counterName);

    @EntityGraph(attributePaths = {"items"})
    List<BillOrder> findByStatusOrderByCreatedAtDesc(String status);

    @EntityGraph(attributePaths = {"items"})
    List<BillOrder> findByStatusNotOrderByCreatedAtDesc(String status);

    @EntityGraph(attributePaths = {"items"})
    List<BillOrder> findByModeOrderByCreatedAtDesc(String mode);

    @EntityGraph(attributePaths = {"items"})
    @Query("""
        SELECT o FROM BillOrder o
        WHERE LOWER(o.billNo) LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(o.tokenNo) LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(o.customerName) LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(o.customerPhone) LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(o.counterName) LIKE LOWER(CONCAT('%', :q, '%'))
        ORDER BY o.createdAt DESC
        """)
    List<BillOrder> searchOrders(@Param("q") String query);

    @Query("SELECT COALESCE(MAX(o.id), 0) FROM BillOrder o")
    Long findMaxId();
}
