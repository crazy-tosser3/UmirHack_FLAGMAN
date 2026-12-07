package com.bitbyte.pantry.demo.seed;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import com.bitbyte.pantry.catalog.entity.DishEntity;
import com.bitbyte.pantry.catalog.entity.DishIngredientEntity;
import com.bitbyte.pantry.catalog.entity.IngredientEntity;
import com.bitbyte.pantry.catalog.repository.DishRepository;
import com.bitbyte.pantry.catalog.repository.IngredientRepository;
import com.bitbyte.pantry.common.transaction.Transactions;
import com.bitbyte.pantry.demo.config.SeedProperties;
import com.bitbyte.pantry.inventory.dto.CreateDeliveryRequest;
import com.bitbyte.pantry.inventory.service.DeliveryService;

// Демо-каталог и стартовая поставка для пустой БД. Редактирование каталога — функционал admin
@Component
public class DemoDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final IngredientRepository ingredientRepo;
    private final DishRepository dishRepo;
    private final DeliveryService deliveryService;
    private final Transactions tx;
    private final boolean enabled;

    public DemoDataSeeder(IngredientRepository ingredientRepo, DishRepository dishRepo, DeliveryService deliveryService,
            Transactions tx, SeedProperties seedProperties) {
        this.ingredientRepo = ingredientRepo;
        this.dishRepo = dishRepo;
        this.deliveryService = deliveryService;
        this.tx = tx;
        this.enabled = seedProperties.enabled();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!enabled || ingredientRepo.count() > 0) {
            return;
        }
        Map<String, IngredientEntity> ingredients = tx.write(status -> seedCatalog());
        seedDelivery(ingredients);
        log.info("Загружен демо-каталог: {} ингредиентов, {} блюд", ingredients.size(), dishRepo.count());
    }

    private Map<String, IngredientEntity> seedCatalog() {
        Map<String, IngredientEntity> i = new LinkedHashMap<>();
        for (String[] row : new String[][] {
                {"Моцарелла", "g"}, {"Томатный соус", "g"}, {"Тесто для пиццы", "g"}, {"Пепперони", "g"},
                {"Шампиньоны", "g"}, {"Куриное филе", "g"}, {"Салат романо", "g"}, {"Пармезан", "g"},
                {"Сливки", "ml"}, {"Спагетти", "g"}, {"Бекон", "g"}, {"Яйцо", "pcs"}}) {
            i.put(row[0], ingredientRepo.save(new IngredientEntity(row[0], row[1])));
        }

        dish("Пицца Маргарита", i, "Тесто для пиццы", 250, "Томатный соус", 80, "Моцарелла", 120);
        dish("Пицца Пепперони", i, "Тесто для пиццы", 250, "Томатный соус", 80, "Моцарелла", 100, "Пепперони", 70);
        dish("Пицца с грибами", i, "Тесто для пиццы", 250, "Томатный соус", 60, "Моцарелла", 100, "Шампиньоны", 80);
        dish("Цезарь с курицей", i, "Салат романо", 120, "Куриное филе", 100, "Пармезан", 20);
        dish("Паста Карбонара", i, "Спагетти", 120, "Бекон", 60, "Сливки", 80, "Яйцо", 1, "Пармезан", 15);
        return i;
    }

    private void dish(String name, Map<String, IngredientEntity> ingredients, Object... recipe) {
        DishEntity dish = new DishEntity(name);
        for (int k = 0; k < recipe.length; k += 2) {
            dish.getIngredients().add(new DishIngredientEntity(
                    dish, ingredients.get((String) recipe[k]), BigDecimal.valueOf((Integer) recipe[k + 1])));
        }
        dishRepo.save(dish);
    }

    private void seedDelivery(Map<String, IngredientEntity> ingredients) {
        Instant now = Instant.now();
        Object[][] stock = {
                {"Моцарелла", 3000, 20}, {"Моцарелла", 5000, 120}, {"Томатный соус", 4000, 96},
                {"Тесто для пиццы", 8000, 48}, {"Пепперони", 1500, 30}, {"Шампиньоны", 600, 14},
                {"Куриное филе", 2500, 60}, {"Салат романо", 1500, 36}, {"Пармезан", 800, 240},
                {"Сливки", 2000, 72}, {"Спагетти", 5000, 720}, {"Бекон", 300, 100}, {"Яйцо", 30, 200}};

        List<CreateDeliveryRequest.Item> items = new ArrayList<>();
        for (Object[] row : stock) {
            CreateDeliveryRequest.Item item = new CreateDeliveryRequest.Item();
            item.setIngredientId(ingredients.get((String) row[0]).getId());
            item.setQuantity(BigDecimal.valueOf((Integer) row[1]));
            item.setExpiresAt(now.plus(Duration.ofHours((Integer) row[2])));
            items.add(item);
        }

        CreateDeliveryRequest delivery = new CreateDeliveryRequest();
        delivery.setDeliveryNumber("DEMO-0001");
        delivery.setReceivedAt(now);
        delivery.setItems(items);
        deliveryService.create(delivery, null);
    }
}
