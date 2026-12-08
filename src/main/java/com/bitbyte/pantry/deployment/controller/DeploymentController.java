package com.bitbyte.pantry.deployment.controller;

import java.time.Instant;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.deployment.dto.DeploymentStatusResponse;
import com.bitbyte.pantry.deployment.entity.DeploymentEntity;
import com.bitbyte.pantry.deployment.model.ActivationState;
import com.bitbyte.pantry.deployment.service.DeploymentService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1 + "/deployment")
@RequiredArgsConstructor
public class DeploymentController {

    private final DeploymentService deploymentService;

    @GetMapping("/status")
    public DeploymentStatusResponse status() {
        DeploymentEntity deployment = deploymentService.current();
        Instant now = Instant.now();

        String status;
        if (deploymentService.properties().activationRequired()
                && deployment.getActivationState() == ActivationState.UNACTIVATED) {
            status = "UNACTIVATED";
        } else if (deployment.isSuspended()) {
            status = "SUSPENDED";
        } else if (now.isAfter(deploymentService.graceDeadline())) {
            status = "GRACE_EXPIRED";
        } else if (now.isAfter(deploymentService.offlineDeadline())) {
            status = "STALE";
        } else {
            status = "ONLINE";
        }

        return new DeploymentStatusResponse(
                deployment.getMode().apiValue(),
                deployment.getActivationState().name(),
                status,
                deployment.isActivated(),
                deploymentService.properties().activationRequired(),
                deploymentService.hasVerifiedSnapshot(),
                deployment.getInstanceId(),
                deployment.getRestaurantId(),
                deployment.getOrgId(),
                deployment.getLastSyncAt(),
                deploymentService.graceDeadline(),
                deployment.getLastStatusVersion(),
                deploymentService.properties().offlineTtl().toSeconds(),
                deploymentService.properties().offlineGrace().toSeconds(),
                deploymentService.properties().supportUrl());
    }
}
