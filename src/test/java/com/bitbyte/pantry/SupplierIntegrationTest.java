package com.bitbyte.pantry;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.catalog.entity.IngredientEntity;
import com.bitbyte.pantry.support.IntegrationTest;

import tools.jackson.databind.JsonNode;

class SupplierIntegrationTest extends IntegrationTest {
    private static final String EMAIL = "supplier@test.local";
    private static final String KEY_PREFIX = "pantry-";

    private String admin;

    @BeforeEach
    void setUp() {
        admin = tokenFor(Role.ADMIN);
    }

    @Test
    void supplierRegistersGetsApiKeyAndCreatesSupplyPlan() {
        String code = codeFrom(post("/admin/users/invite", admin, Map.of("role", "supplier")).body());

        Response registered = post("/auth/register", null, registration(EMAIL, code));
        assertThat(registered.status()).isEqualTo(201);
        assertThat(registered.body().get("user").get("role").asString()).isEqualTo("supplier");

        String supplierToken = login(EMAIL, PASSWORD).body().get("accessToken").asString();
        assertThat(get("/deliveries", supplierToken).status()).isEqualTo(403);

        Response createdKey = post("/supplier/api-keys", supplierToken, Map.of("name", "ERP"));
        assertThat(createdKey.status()).isEqualTo(201);
        String apiKey = createdKey.body().get("apiKey").asString();
        UUID keyId = UUID.fromString(createdKey.body().get("id").asString());
        assertThat(apiKey).startsWith(KEY_PREFIX);
        UUID.fromString(apiKey.substring(KEY_PREFIX.length()));

        Response keys = get("/supplier/api-keys", supplierToken);
        assertThat(keys.status()).isEqualTo(200);
        assertThat(keys.body().size()).isEqualTo(1);
        assertThat(keys.body().get(0).has("apiKey")).isFalse();

        IngredientEntity flour = ingredient("Мука", "g");
        Response createdPlan = post("/supply/plans", apiKey, plan(flour, "5000"));
        assertThat(createdPlan.status()).isEqualTo(201);
        assertThat(createdPlan.body().get("status").asString()).isEqualTo("planned");
        assertThat(createdPlan.body().get("supplierName").asString()).isEqualTo("Тест");
        assertThat(createdPlan.body().get("items").get(0).get("ingredientName").asString()).isEqualTo("Мука");
        String planId = createdPlan.body().get("id").asString();

        Response ownPlans = get("/supply/plans", null, "X-API-Key", apiKey);
        assertThat(ownPlans.status()).isEqualTo(200);
        assertThat(ownPlans.body().get("total").asLong()).isEqualTo(1);

        assertThat(get("/supplier/api-keys", null, "X-API-Key", apiKey).status()).isEqualTo(403);
        assertThat(get("/supply/plans", supplierToken).body().get("total").asLong()).isEqualTo(1);

        Response staffPlans = get("/supply-plans?status=planned", admin);
        assertThat(staffPlans.status()).isEqualTo(200);
        assertThat(staffPlans.body().get("total").asLong()).isEqualTo(1);
        assertThat(staffPlans.body().get("items").get(0).get("itemsCount").asInt()).isEqualTo(1);
        assertThat(get("/supply-plans/" + planId, admin).body().get("items").size()).isEqualTo(1);

        assertThat(send("DELETE", "/supplier/api-keys/" + keyId, supplierToken, null).status()).isEqualTo(204);
        Response revoked = get("/supply/plans", null, "X-API-Key", apiKey);
        assertThat(revoked.status()).isEqualTo(401);
        assertThat(revoked.code()).isEqualTo("INVALID_API_KEY");
    }

    @Test
    void supplyPlanValidationOwnershipAndCancellation() {
        String firstSupplier = tokenFor(Role.SUPPLIER);
        String secondSupplier = tokenFor(Role.SUPPLIER);
        IngredientEntity flour = ingredient("Мука", "g");

        Response created = post("/supply/plans", firstSupplier, plan(flour, "1000"));
        assertThat(created.status()).isEqualTo(201);
        String planId = created.body().get("id").asString();

        Response foreign = get("/supply/plans/" + planId, secondSupplier);
        assertThat(foreign.status()).isEqualTo(404);
        assertThat(foreign.code()).isEqualTo("SUPPLY_PLAN_NOT_FOUND");

        Map<String, Object> past = plan(flour, "1000");
        past.put("plannedAt", Instant.now().minusSeconds(60).toString());
        assertThat(post("/supply/plans", firstSupplier, past).status()).isEqualTo(400);

        Map<String, Object> duplicate = plan(List.of(item(flour.getId(), "1"), item(flour.getId(), "2")));
        assertThat(post("/supply/plans", firstSupplier, duplicate).code()).isEqualTo("VALIDATION_ERROR");

        Map<String, Object> unknown = plan(List.of(item(UUID.randomUUID(), "1")));
        Response missing = post("/supply/plans", firstSupplier, unknown);
        assertThat(missing.status()).isEqualTo(404);
        assertThat(missing.code()).isEqualTo("INGREDIENT_NOT_FOUND");

        Response cancelled = send("DELETE", "/supply/plans/" + planId, firstSupplier, null);
        assertThat(cancelled.status()).isEqualTo(200);
        assertThat(cancelled.body().get("status").asString()).isEqualTo("cancelled");
        assertThat(send("DELETE", "/supply/plans/" + planId, firstSupplier, null).body()
                .get("status").asString()).isEqualTo("cancelled");
    }

    private static Map<String, Object> plan(IngredientEntity ingredient, String quantity) {
        return plan(List.of(item(ingredient.getId(), quantity)));
    }

    private static Map<String, Object> plan(List<Map<String, Object>> items) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("plannedAt", Instant.now().plus(Duration.ofDays(2)).toString());
        body.put("comment", "Плановая поставка");
        body.put("items", items);
        return body;
    }

    private static Map<String, Object> item(UUID ingredientId, String quantity) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("ingredientId", ingredientId);
        item.put("quantity", quantity);
        return item;
    }

    private static String codeFrom(JsonNode invite) {
        String url = invite.get("inviteUrl").asString();
        return url.substring(url.indexOf("code=") + "code=".length());
    }
}
