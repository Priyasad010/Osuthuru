-- Osuthuru - DEMONSTRATION CONTENT: batches, quiz, dosha matches, sample herb and safety text.
-- No accounts, orders, reviews or coupons. For a demonstration site only:
--   php bin/shared/load_showcase.php
-- All health, safety and dosha text here is placeholder text marked DEMO or
-- SAMPLE. It is NOT medical information.
-- Safe to run again: rows are only added when missing.
SET NAMES utf8mb4;

-- Batches: one genuine, one expiring soon, one recalled (tokens are random)
INSERT IGNORE INTO `product_batch` (`batch_id`, `product_id`, `batch_code`, `manufactured_on`, `expires_on`, `source_location`, `supplier_name`, `public_token`, `status`, `units`) VALUES
(9001, 1, 'DEMO-NEEM-01', CURDATE() - INTERVAL 60 DAY, CURDATE() + INTERVAL 300 DAY, 'Demo garden, Anuradhapura', 'Demo supplier', LOWER(HEX(RANDOM_BYTES(16))), 'active', 100),
(9002, 17, 'DEMO-TEA-02', CURDATE() - INTERVAL 340 DAY, CURDATE() + INTERVAL 20 DAY, 'Demo garden, Matale', 'Demo supplier', LOWER(HEX(RANDOM_BYTES(16))), 'active', 40),
(9003, 20, 'DEMO-BALM-03', CURDATE() - INTERVAL 90 DAY, CURDATE() + INTERVAL 200 DAY, 'Demo workshop, Colombo', 'Demo supplier', LOWER(HEX(RANDOM_BYTES(16))), 'recalled', 25);

-- Placeholder herb text, only where none has been entered
UPDATE `herb` SET `uses` = 'DEMO TEXT - replace with practitioner-reviewed information.' WHERE `uses` IS NULL;
UPDATE `herb` SET `uses_si` = 'නියැදි පෙළක් - වෛද්‍යවරයෙකු සමාලෝචනය කළ තොරතුරු යොදන්න.' WHERE `uses_si` IS NULL;

-- Dosha quiz, profiles and product matches
UPDATE `quiz_setting` SET `published` = 1 WHERE `id` = 1;
UPDATE `dosha_profile` SET
    `description_en` = 'DEMO TEXT - an admin enters the reviewed description of this type here.',
    `description_si` = 'නියැදි පෙළක් - මෙම වර්ගයේ සමාලෝචනය කළ විස්තරය පරිපාලක මෙහි ඇතුළත් කරයි.'
WHERE `description_en` IS NULL;
INSERT IGNORE INTO `product_dosha` (`product_id`, `dosha`, `strength`) VALUES
(1, 'pitta', 2), (2, 'vata', 3), (12, 'vata', 2), (15, 'pitta', 1), (16, 'pitta', 3), (17, 'kapha', 2), (19, 'pitta', 1), (20, 'kapha', 3);

-- Publish the clearly marked SAMPLE safety entries so the checker can be shown
UPDATE `herb_safety` SET `published` = 1 WHERE `note_en` LIKE 'SAMPLE - not medical information%';
