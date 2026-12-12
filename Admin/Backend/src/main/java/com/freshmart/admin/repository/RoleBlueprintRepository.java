package com.freshmart.admin.repository;

import com.freshmart.admin.entity.RoleBlueprintEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleBlueprintRepository extends JpaRepository<RoleBlueprintEntity, String> {

    List<RoleBlueprintEntity> findAllByOrderByIdAsc();
}
