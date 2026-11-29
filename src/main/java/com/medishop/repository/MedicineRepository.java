package com.medishop.repository;
import com.medishop.model.Medicine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {
    @Query("select m from Medicine m where lower(m.name) like lower(concat('%', :query, '%')) or lower(m.genericName) like lower(concat('%', :query, '%'))")
    List<Medicine> search(String query);
}
