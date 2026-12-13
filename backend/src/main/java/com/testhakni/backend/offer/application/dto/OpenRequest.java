package com.testhakni.backend.offer.application.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.testhakni.backend.catalog.domain.model.ServiceCategory;
import com.testhakni.backend.request.domain.model.ServiceRequest;

/** Demande ouverte vue par un prestataire (sans donnees personnelles du client). */
public record OpenRequest(String id, String title, String description, ServiceCategory category,
                          String city, BigDecimal budget, LocalDate preferredDate,
                          /** Vrai si le client a fait cette demande depuis un service de ce prestataire. */
                          boolean direct) {

    public static OpenRequest from(ServiceRequest r) {
        return from(r, false);
    }

    public static OpenRequest from(ServiceRequest r, boolean direct) {
        return new OpenRequest(r.getId(), r.getTitle(), r.getDescription(), r.getCategory(),
                r.getCity(), r.getBudget(), r.getPreferredDate(), direct);
    }
}
