-- RideShare Java 10
-- Nuk krijon tabela të reja: pranimi përdor kerkesat (Java 7) dhe udhetimet.vende.
-- Përgatitja e testit: udhëtimi fiktiv ID 2 me 2 vende dhe pa kërkesa aktive.
-- Ekzekutohet manualisht në Neon SQL Editor VETËM para testit.

UPDATE udhetimet SET vende = 2 WHERE id = '2';

UPDATE kerkesat
SET status = 'anuluar', updated_at = NOW()
WHERE udhetim_id = '2' AND status IN ('ne_pritje', 'pranuar');

SELECT id, nisja, destinacioni, vende, shofer_id FROM udhetimet ORDER BY id;
