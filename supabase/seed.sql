-- ============================================================================
-- MagalirMart Multi-Vendor Marketplace — Idempotent Catalog & Permissions Seed
-- Run after supabase/schema.sql in your Supabase SQL Editor.
-- ============================================================================

-- 1. ROLE PERMISSIONS MATRIX
INSERT INTO public.role_permissions (role, permission, description) VALUES
  ('customer', 'catalog:read', 'Browse public categories, approved products, and availability'),
  ('customer', 'wishlist:manage_own', 'Save and remove items in personal wishlist'),
  ('customer', 'orders:create_own', 'Place orders using validated Indian shipping addresses'),
  ('customer', 'orders:read_own', 'View personal order history and tracking status'),
  ('customer', 'reviews:create', 'Submit product reviews'),
  ('seller', 'catalog:read', 'Browse public marketplace catalog'),
  ('seller', 'seller:manage_own_profile', 'Edit own business/SHG profile details'),
  ('seller', 'seller:manage_own_products', 'Create and edit own products and variants'),
  ('seller', 'inventory:manage_own', 'Update stock counts and view movement ledger for own products'),
  ('seller', 'orders:fulfill_own_items', 'View and update fulfillment status on own order items'),
  ('admin', 'admin:manage_roles', 'Assign and update user roles and account status'),
  ('admin', 'admin:moderate_sellers', 'Approve, review, or suspend seller onboarding applications'),
  ('admin', 'admin:manage_categories', 'Create and update marketplace categories'),
  ('admin', 'admin:manage_all_products', 'Full moderation access across all vendor products'),
  ('admin', 'admin:manage_all_orders', 'View and update status across all customer orders'),
  ('admin', 'admin:manage_all_inventory', 'Inspect and adjust inventory across all sellers')
ON CONFLICT (role, permission) DO NOTHING;

-- 2. CATEGORIES (10 Existing MagalirMart Departments)
INSERT INTO public.categories (slug, name, description, image_url, subcategories, is_featured, sort_order) VALUES
  ('fashion', 'Fashion', 'Handwoven Pattu sarees, soft silk drapes, daily-wear printed kurtis, and tailored chudithar ensembles.', '/assets/catalog/cat-fashion.jpg', '["Pattu & Soft Silk Sarees","Short Kurtis","Chudithar Sets","Festive Wear"]'::jsonb, true, 1),
  ('beauty-care', 'Beauty & Care', 'All-natural vegetable oil soaps, herbal cleansers, and botanical personal care crafted in small batches.', '/assets/catalog/cat-beauty.jpg', '["Vegetable Oil Soaps","Herbal Hair Care","Botanical Skin Care","Bath Accessories"]'::jsonb, true, 2),
  ('home-living', 'Home & Living', 'Natural clay coolers, woven utility baskets, wall clocks, and mindful home essentials rooted in craft.', '/assets/catalog/cat-homeliving.jpg', '["Clay Kitchenware","Storage Baskets","Wall & Table Clocks","Eco Home Decor"]'::jsonb, true, 3),
  ('eco-green', 'Eco Green', 'Plastic-free alternatives shaped from coconut shell, bamboo, palm leaf, and banana fibre.', '/assets/catalog/cat-ecogreen.jpg', '["Coconut Shell Craft","Bamboo Essentials","Palm Leaf Weaves","Banana Fibre Utility"]'::jsonb, true, 4),
  ('handicrafts', 'Handicrafts', 'Artisan-carved coconut shell sculptures, traditional instruments, and woven fibre treasures.', '/assets/catalog/cat-handicraft.jpg', '["Coconut Shell Decor","Traditional Instruments","Woven Baskets","Artisan Collectibles"]'::jsonb, true, 5),
  ('babies-kids', 'Babies & Kids', 'Festive pattu pavadai skirts and gentle handmade toys designed for comfort and celebration.', '/assets/catalog/cat-babies.jpg', '["Traditional Kids Wear","Soft Toys","Festive Skirts"]'::jsonb, true, 6),
  ('traditional', 'Traditional Collection', 'Heritage South Indian textiles, pooja-ready crafts, and timeless cultural creations.', '/assets/catalog/cat-traditional.jpg', '["Kumari Pattu","Korvai Soft Silk","Traditional Clayware","Temple & Folk Instruments"]'::jsonb, true, 7),
  ('community-products', 'Community Products', 'Direct-from-maker goods produced by rural Women Self-Help Groups (SHGs) across Tamil Nadu.', '/assets/catalog/banner-community.jpg', '["SHG Handwoven Goods","Rural Artisan Crafts","Natural Fibre Baskets"]'::jsonb, true, 8),
  ('self-help-groups', 'Self-Help Groups', 'Collective creations supporting financial independence for women-led micro-enterprises.', '/assets/catalog/prod-60-palm-basket-1.jpg', '["Kanyakumari SHG Crafts","Weaver Collectives","Eco-Craft Units"]'::jsonb, false, 9),
  ('native-special', 'Native Special', 'Traditional rice, cold-pressed oils, palm sweeteners, millets, spices, dry fruits, and native snacks.', '/assets/catalog/cat-dryfruits.png', '["Traditional Rice","Organic Oil","Millets & Pulses","Spices & Masala","Dry Fruits & Nuts","Native Snacks"]'::jsonb, false, 10)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  subcategories = EXCLUDED.subcategories,
  is_featured = EXCLUDED.is_featured,
  sort_order = EXCLUDED.sort_order;

-- 3. APPROVED PARTNER SELLER UNITS (Seeded Artisan Collectives & SHGs)
INSERT INTO public.seller_profiles (
  id, business_name, slug, seller_type, contact_person, phone, email, location, primary_category, description, verification_status
) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Kanyakumari Weavers Collective', 'kanyakumari-weavers-collective', 'Artisan Collective', 'MagalirMart Loom Desk', '+91 94884 11855', 'support@magalirmart.in', 'Kanniyakumari, Tamil Nadu', 'Fashion', 'Traditional Kumari Pattu and handwoven South Indian saree weavers.', 'approved'),
  ('11111111-1111-4111-8111-111111111102', 'Nanjil Coconut Craft SHG', 'nanjil-coconut-craft-shg', 'Self-Help Group (SHG)', 'Nanjil SHG Coordinator', '+91 94885 22966', 'support@magalirmart.in', 'Kanniyakumari, Tamil Nadu', 'Eco Green', 'Women Self-Help Group crafting food-safe coconut shell cups, soap dishes, and tabletop clocks.', 'approved'),
  ('11111111-1111-4111-8111-111111111103', 'Green Craft Women Unit', 'green-craft-women-unit', 'Woman Entrepreneur', 'Green Craft Coordinator', '+91 94884 11855', 'support@magalirmart.in', 'Tamil Nadu', 'Eco Green', 'Plastic-free bamboo flasks and cane storage solutions.', 'approved'),
  ('11111111-1111-4111-8111-111111111104', 'Kumari Terracotta Artisans', 'kumari-terracotta-artisans', 'Artisan Collective', 'Terracotta Craft Lead', '+91 94884 11855', 'support@magalirmart.in', 'Tamil Nadu', 'Home & Living', 'Natural evaporative terracotta coolers and traditional clay instruments.', 'approved'),
  ('11111111-1111-4111-8111-111111111105', 'Coastal Palm & Fibre SHG', 'coastal-palm-fibre-shg', 'Self-Help Group (SHG)', 'Palm Weavers Coordinator', '+91 94885 22966', 'support@magalirmart.in', 'South Tamil Nadu', 'Handicrafts', 'Hand-plaited palmyra palm leaf baskets and banana fibre home organizers.', 'approved'),
  ('11111111-1111-4111-8111-111111111106', 'Magalir Boutique & Apparel Studio', 'magalir-boutique-apparel-studio', 'Woman Entrepreneur', 'Apparel Guild Lead', '+91 94884 11855', 'support@magalirmart.in', 'Tamil Nadu', 'Fashion', 'Women-tailored chudithar ensembles, daily-wear short kurtis, and kids pattu wear.', 'approved')
ON CONFLICT (slug) DO NOTHING;

-- 4. EXISTING 24 PRODUCTS (Preserving original MagalirMart IDs 50-73)
INSERT INTO public.products (
  id, slug, seller_id, category_id, name, short_description, description, price_inr, subcategory, origin, collection_tags, images, specifications, is_best_seller, is_new_arrival, is_community_product, is_active
)
SELECT
  v.id, v.slug, s.id, c.id, v.name, v.short_desc, v.full_desc, v.price_inr, v.subcategory, v.origin, v.tags, v.images, v.specs, v.best, v.arrival, v.comm, true
FROM (
  VALUES
    (68, 'kumari-pattu-saree', 'kanyakumari-weavers-collective', 'fashion', 'Kumari Pattu Saree', 'Traditional South Indian Kumari Pattu saree with luminous border detailing for weddings and festive mornings.', 'Woven with care for auspicious occasions, the Kumari Pattu Saree blends heritage South Indian temple-inspired borders with comfortable all-day drape.', 799.00, 'Pattu & Soft Silk Sarees', 'Kanniyakumari, Tamil Nadu', ARRAY['Ethnic Fashion','Traditional Collections','Festival Specials'], ARRAY['/assets/catalog/prod-68-kumari-pattu.jpg','/assets/catalog/banner-kumari-pattu.jpg'], '[{"label":"Catalog ID","value":"MM-068"},{"label":"Weave Style","value":"Kumari Pattu Traditional"},{"label":"Length","value":"5.5m Saree + 0.8m Unstitched Blouse"}]'::jsonb, true, false, true),
    (67, 'soft-silk-saree-hand-woven', 'kanyakumari-weavers-collective', 'fashion', 'Soft Silk Saree Hand Woven', 'Lightweight Korvai Kottanchi style hand-woven soft silk saree with supple fall and rich pallu contrast.', 'Designed for effortless elegance, this hand-woven soft silk saree offers a breathable, feather-light feel paired with classic Korvai border aesthetics.', 799.00, 'Pattu & Soft Silk Sarees', 'Tamil Nadu', ARRAY['Ethnic Fashion','Traditional Collections'], ARRAY['/assets/catalog/prod-67-soft-silk-saree.jpg','/assets/catalog/banner-saree-1.png'], '[{"label":"Catalog ID","value":"MM-067"},{"label":"Fabric","value":"Hand-Woven Soft Silk Blend"},{"label":"Length","value":"6.3m including Blouse Piece"}]'::jsonb, true, true, true),
    (58, 'kubera-pattu-saree', 'kanyakumari-weavers-collective', 'fashion', 'Kubera Pattu Saree', 'Richly patterned Kubera Pattu saree crafted for celebratory gatherings and bridal gifting.', 'Featuring intricate traditional motifs and a balanced sheen, the Kubera Pattu Saree honours classic Tamil textile heritage at an accessible everyday price.', 999.00, 'Pattu & Soft Silk Sarees', 'Tamil Nadu', ARRAY['Ethnic Fashion','Festival Specials'], ARRAY['/assets/catalog/prod-58-kubera-saree.jpg'], '[{"label":"Catalog ID","value":"MM-058"},{"label":"Style","value":"Kubera Pattu"},{"label":"Blouse Piece","value":"Included (0.8m)"}]'::jsonb, true, false, false),
    (59, 'pattu-art-soft-silk-saree', 'kanyakumari-weavers-collective', 'fashion', 'Pattu Art Soft Silk Saree', 'Art silk & soft silk festive saree with luminous zari border work and sculpted pallu motifs.', 'A signature festive drape combining intricate border artistry with smooth soft-silk comfort—suited for weddings, receptions, and cultural milestones.', 1499.00, 'Pattu & Soft Silk Sarees', 'Tamil Nadu', ARRAY['Ethnic Fashion','Traditional Collections','Festival Specials'], ARRAY['/assets/catalog/prod-59-pattu-saree.jpg','/assets/catalog/banner-saree-2.png'], '[{"label":"Catalog ID","value":"MM-059"},{"label":"Material","value":"Pattu Art Soft Silk"},{"label":"Length","value":"6.2m with Blouse"}]'::jsonb, true, true, false),
    (50, 'coconut-shell-tea-cup', 'nanjil-coconut-craft-shg', 'eco-green', 'Coconut Shell Tea Cup', 'Hand-carved and naturally polished coconut shell tea cup with stable base for sustainable sipping.', 'Turned from mature, discarded coconut shells by women artisans in Kanyakumari, each tea cup is smoothly sanded and finished with natural food-safe oils.', 149.00, 'Coconut Shell Craft', 'Kanniyakumari, Tamil Nadu', ARRAY['Handcrafted Treasures','Eco-Friendly Living','Native Products'], ARRAY['/assets/catalog/prod-50-coconut-teacup.png','/assets/catalog/prod-56-coconut-teacup-sm.jpg'], '[{"label":"Catalog ID","value":"MM-050"},{"label":"Material","value":"100% Natural Coconut Shell"},{"label":"Capacity","value":"Approx. 150 ml"}]'::jsonb, true, false, true),
    (51, 'coconut-shell-table-clock', 'nanjil-coconut-craft-shg', 'handicrafts', 'Coconut Shell Table Clock', 'Artisan-crafted tabletop clock framed in polished natural coconut shell with warm rustic grain.', 'A thoughtful desk or bedside accent uniting precision quartz timekeeping with natural coconut shell craft.', 249.00, 'Coconut Shell Decor', 'Kanniyakumari, Tamil Nadu', ARRAY['Handcrafted Treasures','Eco-Friendly Living'], ARRAY['/assets/catalog/prod-51-coconut-clock.jpg'], '[{"label":"Catalog ID","value":"MM-051"},{"label":"Frame Material","value":"Upcycled Natural Coconut Shell"}]'::jsonb, true, false, true),
    (52, 'bamboo-flask', 'green-craft-women-unit', 'eco-green', 'Bamboo Flask', 'Insulated stainless-interior travel flask encased in sustainably harvested natural bamboo.', 'Carry hot herbal infusions or cool drinking water in a plastic-free bamboo-sheathed vacuum flask.', 499.00, 'Bamboo Essentials', 'Tamil Nadu', ARRAY['Eco-Friendly Living','Handcrafted Treasures'], ARRAY['/assets/catalog/prod-52-bamboo-flask.jpg'], '[{"label":"Catalog ID","value":"MM-052"},{"label":"Capacity","value":"450 ml"}]'::jsonb, true, true, true),
    (53, 'coconut-shell-soap-dish', 'nanjil-coconut-craft-shg', 'beauty-care', 'Coconut Shell Soap Dish', 'Hand-carved coconut shell soap tray designed to keep natural handmade soaps dry and long-lasting.', 'Pair your all-natural vegetable oil soaps with a breathable coconut shell dish.', 249.00, 'Bath Accessories', 'Kanniyakumari, Tamil Nadu', ARRAY['Eco-Friendly Living','Handcrafted Treasures'], ARRAY['/assets/catalog/prod-53-coconut-soapdish.jpg'], '[{"label":"Catalog ID","value":"MM-053"},{"label":"Material","value":"Natural Coconut Shell"}]'::jsonb, false, true, true),
    (54, 'traditional-clay-fridge', 'kumari-terracotta-artisans', 'home-living', 'Traditional Clay Fridge', 'Electricity-free evaporative terracotta clay cooler to keep fruits, vegetables, and milk fresh naturally.', 'Rooted in traditional Indian earthen cooling science, this handcrafted clay fridge cools produce naturally through porous evaporation.', 2999.00, 'Clay Kitchenware', 'Tamil Nadu', ARRAY['Eco-Friendly Living','Traditional Collections','Native Products'], ARRAY['/assets/catalog/prod-54-clay-fridge.png'], '[{"label":"Catalog ID","value":"MM-054"},{"label":"Material","value":"Kiln-Fired Natural Terracotta Clay"}]'::jsonb, true, false, true),
    (55, 'coconut-shell-peacock', 'nanjil-coconut-craft-shg', 'handicrafts', 'Coconut Shell Peacock', 'Intricate hand-assembled peacock figurine sculpted entirely from polished coconut shell segments.', 'A collector-grade centrepiece showcasing patient carving and precision joinery from natural coconut shells.', 2499.00, 'Artisan Collectibles', 'Kanniyakumari, Tamil Nadu', ARRAY['Handcrafted Treasures','Traditional Collections'], ARRAY['/assets/catalog/prod-55-coconut-peacock.jpg'], '[{"label":"Catalog ID","value":"MM-055"},{"label":"Craft","value":"Hand-Carved Coconut Shell Sculpture"}]'::jsonb, false, true, true),
    (56, 'coconut-shell-tea-cup-small', 'nanjil-coconut-craft-shg', 'eco-green', 'Coconut Shell Tea Cup Small', 'Compact handcrafted coconut shell cup suited for South Indian filter coffee, herbal kashayam, or serving.', 'Compact and comfortable in the palm, this small coconut shell cup brings earthen warmth to morning filter coffee.', 149.00, 'Coconut Shell Craft', 'Kanniyakumari, Tamil Nadu', ARRAY['Eco-Friendly Living','Native Products'], ARRAY['/assets/catalog/prod-56-coconut-teacup-sm.jpg','/assets/catalog/prod-50-coconut-teacup.png'], '[{"label":"Catalog ID","value":"MM-056"},{"label":"Capacity","value":"Approx. 100 ml"}]'::jsonb, false, false, true),
    (57, 'baby-skirt-pattu', 'magalir-boutique-apparel-studio', 'babies-kids', 'Baby Skirt Pattu', 'Festive traditional pattu pavadai skirt stitched with gentle cotton lining for little ones.', 'Designed for comfort during festivals, naming ceremonies, and family weddings.', 799.00, 'Traditional Kids Wear', 'Tamil Nadu', ARRAY['Festival Specials','Traditional Collections'], ARRAY['/assets/catalog/prod-57-baby-skirt.jpg'], '[{"label":"Catalog ID","value":"MM-057"},{"label":"Fabric","value":"Pattu Silk Blend with Soft Lining"}]'::jsonb, false, true, false),
    (60, 'palm-leaf-basket', 'coastal-palm-fibre-shg', 'handicrafts', 'Palm Leaf Basket', 'Intricately hand-plaited natural palmyra palm leaf utility and gifting basket.', 'Woven by women palm-leaf artisans using sun-dried palmyra fronds.', 799.00, 'Woven Baskets', 'South Tamil Nadu', ARRAY['Handcrafted Treasures','Eco-Friendly Living','Native Products'], ARRAY['/assets/catalog/prod-60-palm-basket-1.jpg','/assets/catalog/prod-60-palm-basket-2.jpg','/assets/catalog/prod-60-palm-basket-3.jpg'], '[{"label":"Catalog ID","value":"MM-060"},{"label":"Material","value":"Sun-Dried Palmyra Palm Leaf"}]'::jsonb, true, true, true),
    (61, 'bamboo-laundry-basket', 'green-craft-women-unit', 'home-living', 'Bamboo Laundry Basket', 'Breathable, lightweight cane and bamboo woven hamper basket for laundry or living room organization.', 'Replace synthetic plastic hampers with naturally ventilated hand-woven cane and bamboo.', 799.00, 'Storage Baskets', 'Tamil Nadu', ARRAY['Eco-Friendly Living','Handcrafted Treasures'], ARRAY['/assets/catalog/prod-61-bamboo-laundry.jpg'], '[{"label":"Catalog ID","value":"MM-061"},{"label":"Material","value":"Natural Cane & Split Bamboo"}]'::jsonb, false, false, true),
    (62, 'khole-traditional-instrument', 'kumari-terracotta-artisans', 'traditional', 'Khole (Traditional Musical Instrument)', 'Authentic handcrafted double-sided terracotta & leather Khole percussion instrument for bhajan and classical ensembles.', 'Carefully seasoned and tuned by traditional percussion craftspeople.', 4999.00, 'Temple & Folk Instruments', 'India', ARRAY['Traditional Collections','Handcrafted Treasures'], ARRAY['/assets/catalog/prod-62-khole-1.jpg','/assets/catalog/prod-62-khole-2.jpg'], '[{"label":"Catalog ID","value":"MM-062"},{"label":"Body","value":"Hand-Shaped Resonant Clay Shell"}]'::jsonb, false, false, false),
    (63, 'teddy-bear-plush', 'magalir-boutique-apparel-studio', 'babies-kids', 'Teddy Bear', 'Soft huggable plush teddy bear stitched by women artisans for gifting and children''s nurseries.', 'A gentle, comforting plush companion crafted with soft child-friendly fabric.', 299.00, 'Soft Toys', 'Tamil Nadu', ARRAY['Festival Specials'], ARRAY['/assets/catalog/prod-63-teddy.jpg'], '[{"label":"Catalog ID","value":"MM-063"}]'::jsonb, false, false, false),
    (64, 'banana-fibre-basket', 'coastal-palm-fibre-shg', 'eco-green', 'Banana Fibre Basket', 'Compact hand-woven banana pseudo-stem fibre organizer basket for fruits, keys, or vanity items.', 'Transforming agricultural banana stem waste into refined homeware.', 249.00, 'Banana Fibre Utility', 'Kanniyakumari, Tamil Nadu', ARRAY['Eco-Friendly Living','Handcrafted Treasures','Native Products'], ARRAY['/assets/catalog/prod-64-banana-basket.png'], '[{"label":"Catalog ID","value":"MM-064"},{"label":"Material","value":"100% Natural Banana Fibre"}]'::jsonb, true, false, true),
    (65, 'chudithar-set-classic', 'magalir-boutique-apparel-studio', 'fashion', 'Chudithar Set — Classic Print', 'Breathable cotton-blend unstitched/semi-stitched chudithar material with matching dupatta.', 'Thoughtfully curated ethnic suit set featuring soft skin-friendly fabric and coordinating dupatta.', 1299.00, 'Chudithar Sets', 'Tamil Nadu', ARRAY['Ethnic Fashion'], ARRAY['/assets/catalog/prod-65-chudithar-1.jpg','/assets/catalog/prod-66-chudithar-2.jpg'], '[{"label":"Catalog ID","value":"MM-065"}]'::jsonb, false, true, false),
    (66, 'chudithar-set-festive', 'magalir-boutique-apparel-studio', 'fashion', 'Chudithar Set — Festive Drape', 'Refined festive chudithar material featuring traditional patterning and soft coordinating shawl.', 'Designed for comfort across family functions and office celebrations.', 1299.00, 'Chudithar Sets', 'Tamil Nadu', ARRAY['Ethnic Fashion','Festival Specials'], ARRAY['/assets/catalog/prod-66-chudithar-2.jpg','/assets/catalog/prod-65-chudithar-1.jpg'], '[{"label":"Catalog ID","value":"MM-066"}]'::jsonb, false, false, false),
    (69, 'printed-short-kurti-daily', 'magalir-boutique-apparel-studio', 'fashion', 'Printed Short Kurti — Daily Wear', 'Printed short kurti in soft breathable fabric tailored for home, office, and college wear.', 'Effortless everyday comfort meets understated Indian print work.', 949.00, 'Short Kurtis', 'India', ARRAY['Ethnic Fashion'], ARRAY['/assets/catalog/prod-69-kurti-printed.jpg'], '[{"label":"Catalog ID","value":"MM-069"}]'::jsonb, false, true, false),
    (70, 'printed-short-kurti-34-sleeve', 'magalir-boutique-apparel-studio', 'fashion', 'Printed Short Kurti — 3/4 Sleeves', 'Printed short-length kurti with 3/4 sleeves and comfortable tailored silhouette.', 'Crafted with soft breathable fabric and neat 3/4 sleeves.', 1299.00, 'Short Kurtis', 'India', ARRAY['Ethnic Fashion'], ARRAY['/assets/catalog/prod-70-kurti-34.jpg'], '[{"label":"Catalog ID","value":"MM-070"}]'::jsonb, false, true, false),
    (71, 'short-kurti-soft-breathable', 'magalir-boutique-apparel-studio', 'fashion', 'Short Kurti Soft Breathable Fabric', 'Airy short kurti tailored from soft breathable fabric for warm-weather everyday comfort.', 'Designed for long days at college, office, or home.', 999.00, 'Short Kurtis', 'India', ARRAY['Ethnic Fashion'], ARRAY['/assets/catalog/prod-71-kurti-soft.jpg'], '[{"label":"Catalog ID","value":"MM-071"}]'::jsonb, false, true, false),
    (72, 'short-kurti-yellow', 'magalir-boutique-apparel-studio', 'fashion', 'Short Kurti Yellow — Daily Wear', 'Sunny yellow soft-fabric short kurti suited for office, college, and casual festive days.', 'Bright turmeric-inspired yellow hue in gentle daily-wear fabric.', 899.00, 'Short Kurtis', 'India', ARRAY['Ethnic Fashion','Festival Specials'], ARRAY['/assets/catalog/prod-72-kurti-yellow.jpg'], '[{"label":"Catalog ID","value":"MM-072"}]'::jsonb, true, true, false),
    (73, 'short-kurti-printed-home-office', 'magalir-boutique-apparel-studio', 'fashion', 'Short Kurti Printed — Home, Office & College', 'Light, daily-wear friendly printed short kurti in soft breathable fabric.', 'All-season daily-wear kurti designed by women-led apparel makers.', 999.00, 'Short Kurtis', 'India', ARRAY['Ethnic Fashion'], ARRAY['/assets/catalog/prod-73-kurti-daily.jpg'], '[{"label":"Catalog ID","value":"MM-073"}]'::jsonb, false, true, false)
) AS v(id, slug, seller_slug, cat_slug, name, short_desc, full_desc, price_inr, subcategory, origin, tags, images, specs, best, arrival, comm)
JOIN public.seller_profiles s ON s.slug = v.seller_slug
JOIN public.categories c ON c.slug = v.cat_slug
ON CONFLICT (id) DO NOTHING;

SELECT setval(
  pg_get_serial_sequence('public.products', 'id'),
  COALESCE((SELECT MAX(id) FROM public.products), 1)
);

-- 5. PRODUCT VARIANTS FOR EXISTING ITEMS
INSERT INTO public.product_variants (product_id, option_name, option_value, sku) VALUES
  (68, 'Drape Variant', 'Classic Festive', 'MM-068-CLASSIC'),
  (68, 'Drape Variant', 'With Unstitched Blouse', 'MM-068-BLOUSE'),
  (67, 'Finish', 'Standard Fold', 'MM-067-STD'),
  (67, 'Finish', 'Gift Wrapped', 'MM-067-GIFT'),
  (57, 'Age Group', '1–2 Years', 'MM-057-1Y'),
  (57, 'Age Group', '2–4 Years', 'MM-057-2Y'),
  (57, 'Age Group', '4–6 Years', 'MM-057-4Y'),
  (65, 'Size', 'Unstitched Material', 'MM-065-UN'),
  (65, 'Size', 'M', 'MM-065-M'),
  (65, 'Size', 'L', 'MM-065-L'),
  (65, 'Size', 'XL', 'MM-065-XL'),
  (66, 'Size', 'Unstitched Material', 'MM-066-UN'),
  (66, 'Size', 'M', 'MM-066-M'),
  (66, 'Size', 'L', 'MM-066-L'),
  (66, 'Size', 'XL', 'MM-066-XL'),
  (69, 'Size', 'S', 'MM-069-S'),
  (69, 'Size', 'M', 'MM-069-M'),
  (69, 'Size', 'L', 'MM-069-L'),
  (69, 'Size', 'XL', 'MM-069-XL'),
  (69, 'Size', 'XXL', 'MM-069-XXL'),
  (70, 'Size', 'S', 'MM-070-S'),
  (70, 'Size', 'M', 'MM-070-M'),
  (70, 'Size', 'L', 'MM-070-L'),
  (70, 'Size', 'XL', 'MM-070-XL'),
  (71, 'Size', 'S', 'MM-071-S'),
  (71, 'Size', 'M', 'MM-071-M'),
  (71, 'Size', 'L', 'MM-071-L'),
  (71, 'Size', 'XL', 'MM-071-XL'),
  (72, 'Size', 'S', 'MM-072-S'),
  (72, 'Size', 'M', 'MM-072-M'),
  (72, 'Size', 'L', 'MM-072-L'),
  (72, 'Size', 'XL', 'MM-072-XL'),
  (73, 'Size', 'S', 'MM-073-S'),
  (73, 'Size', 'M', 'MM-073-M'),
  (73, 'Size', 'L', 'MM-073-L'),
  (73, 'Size', 'XL', 'MM-073-XL')
ON CONFLICT (product_id, option_name, option_value) DO NOTHING;

-- 6. INITIAL INVENTORY ITEMS FOR ALL SEEDED PRODUCTS
INSERT INTO public.inventory_items (product_id, variant_id, seller_id, stock_qty, reserved_qty, low_stock_threshold)
SELECT p.id, NULL, p.seller_id, 25, 0, 5
FROM public.products p
ON CONFLICT DO NOTHING;

INSERT INTO public.inventory_movements (inventory_id, change_qty, reason, notes)
SELECT inv.id, inv.stock_qty, 'initial_seed', 'Initial Phase 1 catalog stock seed'
FROM public.inventory_items inv
WHERE NOT EXISTS (
  SELECT 1 FROM public.inventory_movements m WHERE m.inventory_id = inv.id
);
