package com.bitbyte.pantry.common.transaction;

import java.util.function.Consumer;

import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Единая точка создания транзакций для сервисов.
 *
 * <p>Явные {@link TransactionTemplate} нужны там, где транзакция должна
 * охватывать не только вызов репозитория, но и публикацию событий/повторное
 * чтение. Для обычных случаев используйте {@code @Transactional}.
 */
@Component
public class Transactions {

    private final TransactionTemplate writeTemplate;
    private final TransactionTemplate readOnlyTemplate;

    public Transactions(PlatformTransactionManager transactionManager) {
        this.writeTemplate = new TransactionTemplate(transactionManager);
        this.readOnlyTemplate = new TransactionTemplate(transactionManager);
        this.readOnlyTemplate.setReadOnly(true);
    }

    /** Выполняет действие в транзакции с записью. */
    public <T> T write(TransactionCallback<T> action) {
        return writeTemplate.execute(action);
    }

    /** Выполняет действие в read-only транзакции. */
    public <T> T read(TransactionCallback<T> action) {
        return readOnlyTemplate.execute(action);
    }

    /** Выполняет действие с записью, не возвращая результат. */
    public void writeWithoutResult(Consumer<TransactionStatus> action) {
        writeTemplate.executeWithoutResult(action);
    }
}
