package com.testhakni.backend.request.domain.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.testhakni.backend.catalog.domain.model.ServiceCategory;
import com.testhakni.backend.request.domain.model.RequestStatus;
import com.testhakni.backend.request.domain.model.ServiceRequest;

/** Port du domaine : demandes de service des clients. */
public interface ServiceRequestRepository {

    Optional<ServiceRequest> findById(String id);

    boolean existsById(String id);

    ServiceRequest save(ServiceRequest request);

    /** Du plus recent au plus ancien. */
    List<ServiceRequest> findByCustomerId(String customerId);

    /** Du plus recent au plus ancien. */
    List<ServiceRequest> findByCustomerIdAndStatus(String customerId, RequestStatus status);

    /**
     * Demandes OPEN visibles par un prestataire, plus recentes d'abord :
     * celles d'une de ses categories dans sa ville (insensible a la casse),
     * et toutes celles faites depuis un de ses services (serviceIds), quelles que soient la categorie et la ville.
     */
    List<ServiceRequest> findOpenMatching(Collection<ServiceCategory> categories, String city,
                                          Collection<String> serviceIds);

    /**
     * Ecrit atomiquement sur la demande si elle est encore OPEN et compatible, afin que l'acceptation
     * et l'annulation concurrentes ne puissent pas manquer une offre tardive.
     * Vide si la demande n'existe pas ou n'est pas eligible.
     */
    Optional<ServiceRequest> touchIfOpenMatching(String id, Collection<ServiceCategory> categories, String city,
                                                 Collection<String> serviceIds);

    /** Transition atomique de statut : true si la demande etait bien dans le statut attendu. */
    boolean changeStatus(String id, RequestStatus expected, RequestStatus target);

    /** Annule atomiquement une demande encore ouverte. */
    boolean cancelIfOpen(String id);

    long count();
}
