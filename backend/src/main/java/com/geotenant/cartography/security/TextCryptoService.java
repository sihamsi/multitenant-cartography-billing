package com.geotenant.cartography.security;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class TextCryptoService {

  private static final String ALGO = "AES/GCM/NoPadding";
  private static final int GCM_TAG_LENGTH = 128;
  private static final int IV_LENGTH = 12;

  private final byte[] secretKey;
  private final SecureRandom secureRandom = new SecureRandom();

  public TextCryptoService(@Value("${app.crypto.secret:local-dev-cartography-secret-key-32b}") String secret) {
    byte[] raw = secret.getBytes(StandardCharsets.UTF_8);
    this.secretKey = new byte[32];
    for (int i = 0; i < this.secretKey.length; i++) {
      this.secretKey[i] = i < raw.length ? raw[i] : (byte) i;
    }
  }

  public String encrypt(String plain) {
    if (!StringUtils.hasText(plain)) {
      return "";
    }
    try {
      byte[] iv = new byte[IV_LENGTH];
      secureRandom.nextBytes(iv);
      Cipher cipher = Cipher.getInstance(ALGO);
      cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(secretKey, "AES"), new GCMParameterSpec(GCM_TAG_LENGTH, iv));
      byte[] encrypted = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
      return Base64.getEncoder().encodeToString(iv) + ":" + Base64.getEncoder().encodeToString(encrypted);
    } catch (Exception e) {
      throw new IllegalStateException("Unable to encrypt value", e);
    }
  }

  public String decrypt(String encrypted) {
    if (!StringUtils.hasText(encrypted)) {
      return "";
    }
    try {
      String[] parts = encrypted.split(":");
      if (parts.length != 2) {
        return encrypted;
      }
      byte[] iv = Base64.getDecoder().decode(parts[0]);
      byte[] payload = Base64.getDecoder().decode(parts[1]);
      Cipher cipher = Cipher.getInstance(ALGO);
      cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(secretKey, "AES"), new GCMParameterSpec(GCM_TAG_LENGTH, iv));
      return new String(cipher.doFinal(payload), StandardCharsets.UTF_8);
    } catch (Exception e) {
      return encrypted;
    }
  }
}
