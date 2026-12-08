package com.bitbyte.pantry.restaurant.dto;

import com.bitbyte.pantry.auth.model.Role;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class CreateMemberRequest {

    @NotBlank
    @Size(max = 100)
    private String name;

    @NotBlank
    @Email
    @Size(max = 255)
    private String email;

    // Нужен только если аккаунта с таким email ещё нет
    @Size(max = 128)
    private String password;

    @NotNull
    private Role role;
}
