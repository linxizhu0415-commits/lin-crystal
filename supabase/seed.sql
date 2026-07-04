-- Optional starter data for local testing. Images can be added later in the admin panel.

insert into public.beads
  (name, english_name, image_url, image_path, size_mm, unit_price_bhd, stock_quantity, category, effects, active)
select *
from (
  values
    ('粉晶', 'Rose Quartz', null, null, 8, 0.650, 60, 'Rose Quartz', 'Soft pink crystal often chosen for gentle, romantic designs.', true),
    ('紫水晶', 'Amethyst', null, null, 8, 0.700, 55, 'Amethyst', 'Deep purple crystal with a refined, calm look.', true),
    ('虎眼石', 'Tiger Eye', null, null, 10, 0.850, 45, 'Tiger Eye', 'Warm golden-brown stone with a bold cat-eye effect.', true),
    ('玛瑙', 'Agate', null, null, 8, 0.500, 70, 'Agate', 'Layered stone suitable for balanced everyday bracelets.', true),
    ('萤石', 'Fluorite', null, null, 8, 0.750, 40, 'Fluorite', 'Green-purple crystal for fresh gradient designs.', true),
    ('银色隔珠', 'Silver Spacer', null, null, 4, 0.250, 120, 'Accessory', 'Small metal spacer for rhythm and structure.', true)
) as seed(name, english_name, image_url, image_path, size_mm, unit_price_bhd, stock_quantity, category, effects, active)
where not exists (select 1 from public.beads);
