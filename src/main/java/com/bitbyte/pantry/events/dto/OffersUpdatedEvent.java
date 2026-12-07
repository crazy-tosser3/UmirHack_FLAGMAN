package com.bitbyte.pantry.events.dto;

import java.time.Instant;

import lombok.Getter;
import lombok.Setter;

// event: offers.updated
@Setter
@Getter
public class OffersUpdatedEvent {
    private Instant generatedAt;
}
