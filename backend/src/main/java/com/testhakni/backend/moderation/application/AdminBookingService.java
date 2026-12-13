package com.testhakni.backend.moderation.application;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.testhakni.backend.booking.domain.model.Booking;
import com.testhakni.backend.booking.domain.model.BookingStatus;
import com.testhakni.backend.booking.domain.repository.BookingRepository;
import com.testhakni.backend.payment.domain.model.Payment;
import com.testhakni.backend.payment.domain.model.PaymentStatus;
import com.testhakni.backend.payment.domain.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** Vue d'administration : reservations et leur paiement Stripe. */
@Service
@RequiredArgsConstructor
public class AdminBookingService {
    private final BookingRepository bookings;
    private final PaymentRepository payments;

    /** Une reservation avec l'etat de son paiement (le plus significatif : paye, sinon le plus recent). */
    public record AdminBooking(String id, String title, String customerId, String providerId, String serviceId,
                               BigDecimal price, LocalDate date, BookingStatus status, Instant bookedAt,
                               PaymentStatus paymentStatus, BigDecimal paidAmount, String paidCurrency,
                               Instant paidAt) {
    }

    public List<AdminBooking> list() {
        Map<String, Payment> best = new HashMap<>();
        for (Payment p : payments.findAll()) {
            best.merge(p.bookingId(), p, (a, b) -> {
                if (a.status() == PaymentStatus.PAID) return a;
                if (b.status() == PaymentStatus.PAID) return b;
                Instant ta = a.createdAt() == null ? Instant.EPOCH : a.createdAt();
                Instant tb = b.createdAt() == null ? Instant.EPOCH : b.createdAt();
                return tb.isAfter(ta) ? b : a;
            });
        }
        return bookings.findAll().stream().map(b -> {
            Payment p = best.get(b.id());
            Instant bookedAt = b.history() == null || b.history().isEmpty() ? null : b.history().get(0).at();
            return new AdminBooking(b.id(), b.title(), b.customerId(), b.providerId(), b.serviceId(), b.price(),
                    b.proposedDate(), b.status(), bookedAt,
                    p == null ? null : p.status(), p == null ? null : p.amount(), p == null ? null : p.currency(),
                    p == null ? null : p.paidAt());
        }).sorted(Comparator.comparing(AdminBooking::bookedAt, Comparator.nullsLast(Comparator.reverseOrder()))).toList();
    }
}
