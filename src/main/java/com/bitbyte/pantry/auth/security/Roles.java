package com.bitbyte.pantry.auth.security;

import java.util.Set;

import org.springframework.http.HttpStatus;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.common.exception.ApiException;

/**
 * Наборы ролей для типовых проверок доступа.
 *
 * <p>Роль приходит из JWT и кладётся интерсептором в атрибут запроса.
 */
public final class Roles {

    /** Менеджер и администратор. */
    public static final Set<Role> STAFF = Set.of(Role.MANAGER, Role.ADMIN);

    /** Только администратор. */
    public static final Set<Role> ADMIN = Set.of(Role.ADMIN);

    /** Поставщик. */
    public static final Set<Role> SUPPLIER = Set.of(Role.SUPPLIER);

    private Roles() {
    }

    public static void require(Role role, Set<Role> allowed) {
        if (role == null || !allowed.contains(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Недостаточно прав для выполнения операции");
        }
    }
}
