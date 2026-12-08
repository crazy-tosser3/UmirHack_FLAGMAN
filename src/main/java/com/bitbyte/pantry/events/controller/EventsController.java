package com.bitbyte.pantry.events.controller;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.events.service.SseBroadcaster;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1)
@RequiredArgsConstructor
public class EventsController {
    private final SseBroadcaster broadcaster;

    @GetMapping(value = "/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter events() {
        return broadcaster.subscribe(com.bitbyte.pantry.tenant.TenantContext.current());
    }
}
