package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.PrescriptionDtos.*;
import com.pharmacy.pms.entity.*;
import com.pharmacy.pms.exception.BadRequestException;
import com.pharmacy.pms.exception.ResourceNotFoundException;
import com.pharmacy.pms.repository.MedicineRepository;
import com.pharmacy.pms.repository.PrescriptionRepository;
import com.pharmacy.pms.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final MedicineRepository medicineRepository;
    private final UserRepository userRepository;

    public PrescriptionService(PrescriptionRepository prescriptionRepository,
                               MedicineRepository medicineRepository,
                               UserRepository userRepository) {
        this.prescriptionRepository = prescriptionRepository;
        this.medicineRepository = medicineRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<PrescriptionResponse> searchPrescriptions(String keyword, PrescriptionStatus status, String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        Long customerFilter = currentUser.getRole() == Role.CUSTOMER ? currentUser.getId() : null;
        return prescriptionRepository.searchPrescriptions(keyword, status, customerFilter).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PrescriptionResponse getById(Long id, String currentUsername) {
        Prescription rx = prescriptionRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found with ID: " + id));
        User currentUser = findUserByUsername(currentUsername);
        if (currentUser.getRole() == Role.CUSTOMER &&
                (rx.getCustomer() == null || !rx.getCustomer().getId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("You can only view your own prescriptions.");
        }
        return toResponse(rx);
    }

    @Transactional
    public PrescriptionResponse submit(PrescriptionRequest request, String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);

        Prescription rx = new Prescription();
        rx.setPrescriptionCode(generateCode());
        if (currentUser.getRole() == Role.CUSTOMER) {
            rx.setCustomer(currentUser);
            rx.setCustomerName(currentUser.getFullName());
            rx.setCustomerPhone(request.customerPhone() != null && !request.customerPhone().isBlank()
                    ? request.customerPhone().trim() : currentUser.getPhone());
        } else {
            if (request.customerId() != null) {
                User customer = userRepository.findById(request.customerId())
                        .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + request.customerId()));
                rx.setCustomer(customer);
            }
            rx.setCustomerName(request.customerName().trim());
            rx.setCustomerPhone(request.customerPhone() != null ? request.customerPhone().trim() : null);
        }

        rx.setDoctorName(request.doctorName().trim());
        rx.setIssueDate(request.issueDate());
        rx.setStatus(PrescriptionStatus.PENDING);
        rx.setRemarks(request.remarks() != null ? request.remarks().trim() : null);

        for (PrescriptionItemRequest itemReq : request.items()) {
            Medicine medicine = medicineRepository.findById(itemReq.medicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with ID: " + itemReq.medicineId()));
            PrescriptionItem item = new PrescriptionItem();
            item.setPrescription(rx);
            item.setMedicine(medicine);
            item.setDosage(itemReq.dosage() != null ? itemReq.dosage().trim() : null);
            item.setPrescribedQuantity(itemReq.prescribedQuantity());
            item.setInstructions(itemReq.instructions() != null ? itemReq.instructions().trim() : null);
            rx.getItems().add(item);
        }

        return toResponse(prescriptionRepository.save(rx));
    }

    @Transactional
    public PrescriptionResponse verify(Long id, PrescriptionDecisionRequest decision, String pharmacistUsername) {
        User pharmacist = findUserByUsername(pharmacistUsername);
        if (pharmacist.getRole() != Role.PHARMACIST) {
            throw new AccessDeniedException("Only authorized pharmacists can verify prescriptions.");
        }
        Prescription rx = prescriptionRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found with ID: " + id));
        if (rx.getStatus() == PrescriptionStatus.VERIFIED) {
            throw new BadRequestException("Prescription is already verified.");
        }
        rx.setStatus(PrescriptionStatus.VERIFIED);
        rx.setVerifiedBy(pharmacist);
        rx.setVerifiedAt(LocalDateTime.now());
        if (decision != null && decision.remarks() != null && !decision.remarks().isBlank()) {
            rx.setRemarks(decision.remarks().trim());
        }
        return toResponse(prescriptionRepository.save(rx));
    }

    @Transactional
    public PrescriptionResponse reject(Long id, PrescriptionDecisionRequest decision, String pharmacistUsername) {
        User pharmacist = findUserByUsername(pharmacistUsername);
        if (pharmacist.getRole() != Role.PHARMACIST) {
            throw new AccessDeniedException("Only authorized pharmacists can reject prescriptions.");
        }
        Prescription rx = prescriptionRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found with ID: " + id));
        if (decision == null || decision.remarks() == null || decision.remarks().isBlank()) {
            throw new BadRequestException("Rejection remarks are required when rejecting a prescription.");
        }
        rx.setStatus(PrescriptionStatus.REJECTED);
        rx.setVerifiedBy(pharmacist);
        rx.setVerifiedAt(LocalDateTime.now());
        rx.setRemarks(decision.remarks().trim());
        return toResponse(prescriptionRepository.save(rx));
    }

    private User findUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
    }

    private String generateCode() {
        String code;
        do {
            code = "RX-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        } while (prescriptionRepository.findByPrescriptionCodeIgnoreCase(code).isPresent());
        return code;
    }

    private PrescriptionResponse toResponse(Prescription p) {
        List<PrescriptionItemResponse> itemDtos = p.getItems().stream()
                .map(i -> new PrescriptionItemResponse(
                        i.getId(),
                        i.getMedicine().getId(),
                        i.getMedicine().getMedicineCode(),
                        i.getMedicine().getName(),
                        i.getDosage(),
                        i.getPrescribedQuantity(),
                        i.getInstructions()
                ))
                .toList();

        return new PrescriptionResponse(
                p.getId(),
                p.getPrescriptionCode(),
                p.getCustomer() != null ? p.getCustomer().getId() : null,
                p.getCustomerName(),
                p.getCustomerPhone(),
                p.getDoctorName(),
                p.getIssueDate(),
                p.getStatus(),
                p.getRemarks(),
                p.getVerifiedBy() != null ? p.getVerifiedBy().getFullName() : null,
                p.getVerifiedAt(),
                p.getCreatedAt(),
                itemDtos
        );
    }
}
