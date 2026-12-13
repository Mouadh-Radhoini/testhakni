package com.testhakni.backend.review.application.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Avis laisse par le client apres une prestation confirmee : la note suffit, le commentaire est facultatif. */
public record Feedback(@NotNull @Min(1) @Max(5) Integer rating,
                       @Size(max = 2000) String comment) {
}
