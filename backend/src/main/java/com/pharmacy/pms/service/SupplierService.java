package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.SupplierDtos.*;
import com.pharmacy.pms.entity.Supplier;
import com.pharmacy.pms.exception.ConflictException;
import com.pharmacy.pms.exception.ResourceNotFoundException;
import com.pharmacy.pms.repository.PurchaseRepository;
import com.pharmacy.pms.repository.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final PurchaseRepository purchaseRepository;

    public SupplierService(SupplierRepository supplierRepository, PurchaseRepository purchaseRepository) {
        this.supplierRepository = supplierRepository;
        this.purchaseRepository = purchaseRepository;
    }

    @Transactional(readOnly = true)
    public List<SupplierResponse> search(String keyword) {
        return supplierRepository.searchSuppliers(keyword).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SupplierResponse getById(Long id) {
        return toResponse(findSupplier(id));
    }

    @Transactional
    public SupplierResponse create(SupplierRequest request) {
        String email = normalizeEmail(request.email());
        if (email != null && supplierRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Supplier with email '" + email + "' already exists.");
        }
        Supplier s = new Supplier();
        applyFields(s, request, email);
        return toResponse(supplierRepository.save(s));
    }

    @Transactional
    public SupplierResponse update(Long id, SupplierRequest request) {
        Supplier s = findSupplier(id);
        String email = normalizeEmail(request.email());
        if (email != null && supplierRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictException("Another supplier already uses email '" + email + "'.");
        }
        applyFields(s, request, email);
        return toResponse(supplierRepository.save(s));
    }

    @Transactional
    public void delete(Long id) {
        Supplier s = findSupplier(id);
        if (purchaseRepository.existsBySupplierId(id)) {
            throw new ConflictException("Cannot delete supplier '" + s.getName() + "' because purchase orders reference it.");
        }
        supplierRepository.delete(s);
    }

    private void applyFields(Supplier s, SupplierRequest request, String email) {
        s.setName(request.name().trim());
        s.setContactPerson(request.contactPerson() != null ? request.contactPerson().trim() : null);
        s.setEmail(email);
        s.setPhone(request.phone().trim());
        s.setAddress(request.address() != null ? request.address().trim() : null);
        s.setGstNumber(request.gstNumber() != null ? request.gstNumber().trim().toUpperCase() : null);
        s.setActive(request.active() == null || request.active());
    }

    private String normalizeEmail(String email) {
        return (email != null && !email.isBlank()) ? email.trim().toLowerCase() : null;
    }

    private Supplier findSupplier(Long id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with ID: " + id));
    }

    private SupplierResponse toResponse(Supplier s) {
        return new SupplierResponse(
                s.getId(),
                s.getName(),
                s.getContactPerson(),
                s.getEmail(),
                s.getPhone(),
                s.getAddress(),
                s.getGstNumber(),
                s.getActive(),
                s.getCreatedAt()
        );
    }
}
