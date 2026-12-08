package com.bitbyte.pantry.deployment.service;

import java.time.Instant;
import java.util.Optional;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bitbyte.pantry.deployment.config.DeploymentProperties;
import com.bitbyte.pantry.deployment.entity.DeploymentEntity;
import com.bitbyte.pantry.deployment.model.ActivationState;
import com.bitbyte.pantry.deployment.repository.DeploymentRepository;
import com.bitbyte.pantry.deployment.repository.RegistrySnapshotRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Единственная запись о текущем развёртывании: режим, активация и tenant.
 *
 * <p>Режим читается из окружения, а не только из БД, чтобы переключение
 * {@code DEPLOYMENT_MODE} нельзя было отключить правкой строки в базе.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class DeploymentService {

    private final DeploymentRepository deploymentRepo;
    private final RegistrySnapshotRepository snapshotRepo;
    private final DeploymentProperties props;

    private volatile DeploymentEntity cached;
    private volatile Boolean snapshotPresent;

    public synchronized DeploymentEntity current() {
        if (cached != null) {
            return cached;
        }
        DeploymentEntity deployment = deploymentRepo.findById(true).orElseGet(this::create);
        if (deployment.getMode() != props.deploymentMode()) {
            log.warn("DEPLOYMENT_MODE={} не совпадает с сохранённым режимом {}",
                    props.deploymentMode(), deployment.getMode());
        }
        cached = deployment;
        return deployment;
    }

    protected DeploymentEntity create() {
        ActivationState state = props.activationRequired() ? ActivationState.UNACTIVATED : ActivationState.ACTIVE;
        DeploymentEntity deployment = new DeploymentEntity(
                props.deploymentMode(), state, props.restaurantUuid(), props.orgUuid(), props.registryUrl());
        try {
            DeploymentEntity saved = deploymentRepo.saveAndFlush(deployment);
            log.info("Создана запись deployment: instance={}, mode={}, activation={}",
                    saved.getInstanceId(), saved.getMode(), saved.getActivationState());
            return saved;
        } catch (DataIntegrityViolationException e) {
            return deploymentRepo.findById(true).orElseThrow(() -> e);
        }
    }

    @Transactional(readOnly = true)
    public boolean hasVerifiedSnapshot() {
        if (snapshotPresent == null) {
            snapshotPresent = snapshotRepo.count() > 0;
        }
        return snapshotPresent;
    }

    public void markSnapshotPresent() {
        snapshotPresent = true;
    }

    public Instant offlineDeadline() {
        DeploymentEntity deployment = current();
        Instant from = Optional.ofNullable(deployment.getLastSyncAt()).orElse(deployment.getCreatedAt());
        return from.plus(props.offlineTtl());
    }

    public Instant graceDeadline() {
        DeploymentEntity deployment = current();
        return Optional.ofNullable(deployment.getGraceUntil())
                .orElseGet(() -> offlineDeadline().plus(props.offlineGrace()));
    }

    public DeploymentProperties properties() {
        return props;
    }
}
