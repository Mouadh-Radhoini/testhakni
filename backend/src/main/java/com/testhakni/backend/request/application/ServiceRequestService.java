package com.testhakni.backend.request.application;

import java.util.LinkedHashSet;
import java.util.List;

import com.testhakni.backend.catalog.domain.model.ServiceOffering;
import com.testhakni.backend.catalog.domain.model.ServiceStatus;
import com.testhakni.backend.catalog.domain.repository.ServiceOfferingRepository;
import com.testhakni.backend.notification.application.NotificationService;
import com.testhakni.backend.offer.application.OfferService;
import com.testhakni.backend.offer.domain.model.OfferStatus;
import com.testhakni.backend.provider.domain.repository.ProviderProfileRepository;
import com.testhakni.backend.request.application.dto.RequestPayload;
import com.testhakni.backend.request.application.dto.RequestResponse;
import com.testhakni.backend.request.domain.model.RequestStatus;
import com.testhakni.backend.request.domain.model.ServiceRequest;
import com.testhakni.backend.request.domain.repository.ServiceRequestRepository;
import com.testhakni.backend.shared.domain.Text;
import com.testhakni.backend.shared.domain.exception.DomainException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Cas d'usage : demandes de service des clients. REQ-01 / REQ-02 */
@Service
public class ServiceRequestService {

    private final ServiceRequestRepository requestRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final OfferService offers;
    private final ProviderProfileRepository profiles;
    private final NotificationService notifications;

    public ServiceRequestService(ServiceRequestRepository requestRepository,
                                 ServiceOfferingRepository serviceRepository, OfferService offers,
                                 ProviderProfileRepository profiles, NotificationService notifications) {
        this.requestRepository = requestRepository;
        this.serviceRepository = serviceRepository;
        this.offers = offers;
        this.profiles = profiles;
        this.notifications = notifications;
    }

    public RequestResponse create(String customerId, RequestPayload p) {
        String serviceId = Text.trimToNull(p.serviceId());
        String directProvider = null;
        if (serviceId != null) {
            ServiceOffering service = serviceRepository.findById(serviceId)
                    .filter(s -> s.getStatus() == ServiceStatus.ACTIVE)
                    .orElseThrow(() -> DomainException.badRequest("Le service indique n'existe pas ou n'est plus disponible"));
            serviceId = service.getId();
            directProvider = service.getProviderId();
        }
        ServiceRequest request = ServiceRequest.builder()
                .customerId(customerId)
                .serviceId(serviceId)
                .title(p.title().trim())
                .description(p.description().trim())
                .category(p.category())
                .city(p.city().trim())
                .address(Text.trimToNull(p.address()))
                .preferredDate(p.preferredDate())
                .budget(p.budget())
                .status(RequestStatus.OPEN)
                .build();
        ServiceRequest saved = requestRepository.save(request);
        notifyProviders(saved, directProvider);
        return RequestResponse.from(saved);
    }

    /**
     * Cloche des prestataires qui voient la nouvelle demande : celui du service choisi par le client,
     * et ceux de la meme categorie dans la meme ville. Une notification manquee ne bloque pas la demande.
     */
    private void notifyProviders(ServiceRequest r, String directProvider) {
        try {
            var targets = new LinkedHashSet<String>();
            if (directProvider != null) targets.add(directProvider);
            String city = r.getCity().trim();
            profiles.findAvailableByCategory(r.getCategory()).stream()
                    .filter(pr -> pr.getCity() != null && pr.getCity().trim().equalsIgnoreCase(city))
                    .forEach(pr -> targets.add(pr.getUserId()));
            targets.remove(r.getCustomerId());
            for (String provider : targets) {
                notifications.send(provider, "REQUEST_RECEIVED", r.getId(), "Nouvelle demande : " + r.getTitle());
            }
        } catch (RuntimeException ignored) {
            // La demande est enregistree et visible dans "Demandes des clients" meme sans notification
        }
    }

    /** Uniquement les demandes du client connecte, filtrables par statut. */
    public List<RequestResponse> listMine(String customerId, RequestStatus status) {
        List<ServiceRequest> list = status == null
                ? requestRepository.findByCustomerId(customerId)
                : requestRepository.findByCustomerIdAndStatus(customerId, status);
        return list.stream().map(r -> RequestResponse.from(r, offers.countValid(r.getId()))).toList();
    }

    public RequestResponse getMine(String customerId, String requestId) {
        return RequestResponse.from(loadOwned(customerId, requestId), offers.countValid(requestId));
    }

    /** Annulation possible tant que la demande est OPEN. */
    @Transactional
    public RequestResponse cancel(String customerId, String requestId) {
        ServiceRequest request = loadOwned(customerId, requestId);
        if (request.getStatus() != RequestStatus.OPEN) {
            throw DomainException.conflict("Seule une demande ouverte peut etre annulee");
        }
        if (!requestRepository.cancelIfOpen(requestId)) {
            throw DomainException.conflict("Seule une demande ouverte peut etre annulee");
        }
        request.setStatus(RequestStatus.CANCELLED);
        offers.closeRemaining(requestId, OfferStatus.CANCELLED);
        return RequestResponse.from(request);
    }

    /** SEC-02 : 404 si inexistante, 403 si elle appartient a un autre client. */
    ServiceRequest loadOwned(String customerId, String requestId) {
        ServiceRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> DomainException.notFound("Demande introuvable"));
        if (!request.getCustomerId().equals(customerId)) {
            throw DomainException.forbidden("Cette demande ne vous appartient pas");
        }
        return request;
    }
}
