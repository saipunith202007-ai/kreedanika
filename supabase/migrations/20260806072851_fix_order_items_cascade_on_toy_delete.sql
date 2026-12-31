ALTER TABLE order_items
  DROP CONSTRAINT order_items_toy_id_fkey,
  ADD CONSTRAINT order_items_toy_id_fkey
    FOREIGN KEY (toy_id) REFERENCES toys(id) ON DELETE CASCADE;
