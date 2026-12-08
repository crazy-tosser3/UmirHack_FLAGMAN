package com.bitbyte.pantry;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;

import com.bitbyte.pantry.support.IntegrationTest;

class SaasRestaurantIntegrationTest extends IntegrationTest {

    @Test
    void signupCreatesRestaurantAndAdminRole() {
        Response signup = signup("owner@test.local", "Тестовый ресторан");

        assertThat(signup.status()).isEqualTo(201);
        assertThat(signup.body().get("user").get("role").asString()).isEqualTo("admin");
        assertThat(signup.body().get("user").get("restaurantName").asString()).isEqualTo("Тестовый ресторан");
        assertThat(signup.body().get("restaurants")).hasSize(1);
        assertThat(signup.body().get("restaurants").get(0).get("role").asString()).isEqualTo("admin");

        String token = signup.body().get("accessToken").asString();
        Response me = get("/auth/me", token);
        assertThat(me.status()).isEqualTo(200);
        assertThat(me.body().get("role").asString()).isEqualTo("admin");
        assertThat(me.body().get("restaurantName").asString()).isEqualTo("Тестовый ресторан");
        assertThat(me.body().get("restaurants")).hasSize(1);
    }

    @Test
    void adminAddsEmployeeAndEmployeeHasNoAdminRights() {
        Response admin = signup("admin@test.local", "Ресторан А");
        String adminToken = admin.body().get("accessToken").asString();
        String restaurantId = admin.body().get("user").get("restaurantId").asString();

        Response member = post("/restaurants/" + restaurantId + "/members", adminToken, Map.of(
                "name", "Сотрудник",
                "email", "employee@test.local",
                "password", PASSWORD,
                "role", "employee"));
        assertThat(member.status()).isEqualTo(201);
        assertThat(member.body().get("role").asString()).isEqualTo("employee");

        Response login = login("employee@test.local", PASSWORD);
        assertThat(login.status()).isEqualTo(200);
        assertThat(login.body().get("user").get("role").asString()).isEqualTo("employee");
        assertThat(login.body().get("restaurants")).hasSize(1);
        String employeeToken = login.body().get("accessToken").asString();

        assertThat(get("/admin/users", employeeToken).status()).isEqualTo(403);
        assertThat(post("/restaurants/" + restaurantId + "/members", employeeToken, Map.of(
                "name", "Второй",
                "email", "second@test.local",
                "password", PASSWORD,
                "role", "employee")).status()).isEqualTo(403);
        assertThat(post("/restaurants/" + restaurantId + "/invites", employeeToken, Map.of(
                "role", "employee")).status()).isEqualTo(403);
        assertThat(post("/ingredients", employeeToken, Map.of(
                "items", List.of(Map.of("name", "Соль", "unit", "g")))).status()).isEqualTo(403);
        assertThat(get("/ingredients", employeeToken).status()).isEqualTo(200);
    }

    @Test
    void dataIsIsolatedBetweenRestaurants() {
        Response first = signup("first@test.local", "Первый");
        Response second = signup("second@test.local", "Второй");
        String firstToken = first.body().get("accessToken").asString();
        String secondToken = second.body().get("accessToken").asString();

        assertThat(post("/ingredients", firstToken, Map.of(
                "items", List.of(Map.of("name", "Мука", "unit", "g")))).status()).isEqualTo(201);

        Response firstList = get("/ingredients", firstToken);
        Response secondList = get("/ingredients", secondToken);
        assertThat(firstList.body().get("items")).hasSize(1);
        assertThat(secondList.body().get("items")).hasSize(0);

        // Одинаковое имя разрешено в разных ресторанах
        assertThat(post("/ingredients", secondToken, Map.of(
                "items", List.of(Map.of("name", "Мука", "unit", "g")))).status()).isEqualTo(201);
        assertThat(get("/ingredients", secondToken).body().get("items")).hasSize(1);
        assertThat(get("/ingredients", firstToken).body().get("items")).hasSize(1);
    }

    @Test
    void restaurantSwitchChangesContextAndBlocksForeignRestaurant() {
        Response signup = signup("switch@test.local", "Первый");
        String token = signup.body().get("accessToken").asString();
        String cookie = signup.cookieValue("refresh_token");
        String firstRestaurant = signup.body().get("user").get("restaurantId").asString();

        Response created = post("/restaurants", token, Map.of("name", "Второй"));
        assertThat(created.status()).isEqualTo(201);
        String secondRestaurant = created.body().get("id").asString();

        Response switched = post("/auth/switch", token, Map.of("restaurantId", secondRestaurant),
                "Cookie", "refresh_token=" + cookie);
        assertThat(switched.status()).isEqualTo(200);
        assertThat(switched.body().get("user").get("restaurantId").asString()).isEqualTo(secondRestaurant);
        assertThat(switched.body().get("restaurants")).hasSize(2);

        String secondToken = switched.body().get("accessToken").asString();
        assertThat(get("/ingredients", secondToken).body().get("items")).hasSize(0);

        Response other = signup("other@test.local", "Чужой");
        String otherRestaurant = other.body().get("user").get("restaurantId").asString();

        Response foreignSwitch = post("/auth/switch", token, Map.of("restaurantId", otherRestaurant),
                "Cookie", "refresh_token=" + cookie);
        assertThat(foreignSwitch.status()).isEqualTo(403);
        assertThat(get("/restaurants/" + otherRestaurant + "/members", token).status()).isEqualTo(403);
    }

    @Test
    void restaurantInviteAddsMemberAfterRegistration() {
        Response admin = signup("invite-owner@test.local", "Ресторан приглашений");
        String adminToken = admin.body().get("accessToken").asString();
        String restaurantId = admin.body().get("user").get("restaurantId").asString();

        Response invite = post("/restaurants/" + restaurantId + "/invites", adminToken, Map.of(
                "role", "employee",
                "clicks", 1));
        assertThat(invite.status()).isEqualTo(201);
        String code = codeFrom(invite.body().get("inviteUrl").asString());

        Response registered = post("/auth/register", null, Map.of(
                "name", "Приглашённый",
                "email", "invited@test.local",
                "password", PASSWORD,
                "code", code));
        assertThat(registered.status()).isEqualTo(201);

        Response login = login("invited@test.local", PASSWORD);
        assertThat(login.status()).isEqualTo(200);
        assertThat(login.body().get("user").get("role").asString()).isEqualTo("employee");
        assertThat(login.body().get("user").get("restaurantId").asString()).isEqualTo(restaurantId);
        assertThat(login.body().get("restaurants")).hasSize(1);

        Response members = get("/restaurants/" + restaurantId + "/members", adminToken);
        assertThat(members.body()).hasSize(2);

        // Приглашение одноразовое
        assertThat(post("/auth/register", null, Map.of(
                "name", "Ещё один",
                "email", "invited-two@test.local",
                "password", PASSWORD,
                "code", code)).status()).isEqualTo(404);
    }

    @Test
    void restaurantInviteCanBeRevoked() {
        Response admin = signup("revoke-owner@test.local", "Ресторан отзыва");
        String adminToken = admin.body().get("accessToken").asString();
        String restaurantId = admin.body().get("user").get("restaurantId").asString();

        Response invite = post("/restaurants/" + restaurantId + "/invites", adminToken, Map.of(
                "role", "manager"));
        String code = codeFrom(invite.body().get("inviteUrl").asString());

        assertThat(send("DELETE", "/restaurants/" + restaurantId + "/invites/" + code,
                adminToken, null).status()).isEqualTo(204);

        assertThat(post("/auth/register", null, Map.of(
                "name", "Опоздавший",
                "email", "revoked@test.local",
                "password", PASSWORD,
                "code", code)).status()).isEqualTo(404);
    }

    @Test
    void existingAccountCanAcceptRestaurantInvite() {
        Response owner = signup("invite-owner-two@test.local", "Принимающий ресторан");
        String ownerToken = owner.body().get("accessToken").asString();
        String restaurantId = owner.body().get("user").get("restaurantId").asString();

        signup("guest-account@test.local", "Свой ресторан");

        Response invite = post("/restaurants/" + restaurantId + "/invites", ownerToken, Map.of(
                "role", "manager"));
        String code = codeFrom(invite.body().get("inviteUrl").asString());

        Response registered = post("/auth/register", null, Map.of(
                "name", "Гость",
                "email", "guest-account@test.local",
                "password", PASSWORD,
                "code", code));
        assertThat(registered.status()).isEqualTo(201);

        Response login = login("guest-account@test.local", PASSWORD);
        assertThat(login.body().get("restaurants")).hasSize(2);

        Response mine = get("/restaurants", login.body().get("accessToken").asString());
        assertThat(mine.body()).hasSize(2);
        assertThat(mine.body().get(1).get("role").asString()).isEqualTo("manager");
    }

    private static String codeFrom(String inviteUrl) {
        int index = inviteUrl.indexOf("code=");
        return index < 0 ? inviteUrl : inviteUrl.substring(index + "code=".length());
    }

    private Response signup(String email, String restaurantName) {
        return post("/auth/signup", null, Map.of(
                "name", "Владелец",
                "email", email,
                "password", PASSWORD,
                "restaurantName", restaurantName));
    }
}
