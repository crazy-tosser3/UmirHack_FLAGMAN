package com.bitbyte.pantry.deployment.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "registry_snapshot")
@Getter
@Setter
public class RegistrySnapshotEntity {

    @Id
    private Long id;

    @Column(nullable = false, columnDefinition = "text")
    private String jws;

    @Column(nullable = false, length = 64)
    private String sha256;

    @Column(name = "prev_sha256", length = 64)
    private String prevSha256;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    @Column(name = "fetched_at", nullable = false)
    private Instant fetchedAt;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    protected RegistrySnapshotEntity() {
    }
}
