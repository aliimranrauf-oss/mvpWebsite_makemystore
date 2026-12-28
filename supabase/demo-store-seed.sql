-- Run ONCE, after demo-store-schema.sql.
begin;
insert into public.demo_businesses (slug,name_es,name_en,accent,sort) values
 ('salon','Peluquería','Hair salon','#6d3df0',1), ('dental','Clínica dental','Dental clinic','#0873a8',2),
 ('restaurant','Restaurante','Restaurant','#c0391b',3), ('gym','Gimnasio','Gym','#08795a',4)
on conflict do nothing;
insert into public.demo_settings (business,open_time,close_time,slot_gap,open_days,bot_name,bot_tone) values
 ('salon','10:00','20:00',90,'{2,3,4,5,6}','Lucía','friendly'),
 ('dental','10:00','20:00',90,'{2,3,4,5,6}','Marta','formal'),
 ('restaurant','13:00','23:00',60,'{2,3,4,5,6}','Pablo','friendly'),
 ('gym','07:00','22:00',60,'{1,2,3,4,5,6}','Álex','friendly')
on conflict do nothing;
insert into public.demo_services (business,name_es,name_en,price,deposit,sort) values
 ('salon','Corte','Haircut',18,10,1), ('salon','Coloración','Colouring',35,20,2), ('salon','Tratamiento','Treatment',30,15,3),
 ('dental','Revisión','Check-up',30,10,1), ('dental','Limpieza','Cleaning',55,15,2), ('dental','Blanqueamiento','Whitening',180,40,3),
 ('restaurant','Mesa para 2','Table for 2',0,10,1), ('restaurant','Mesa para 4','Table for 4',0,20,2), ('restaurant','Menú degustación','Tasting menu',45,15,3),
 ('gym','Clase de prueba','Trial class',10,5,1), ('gym','Entrenador personal','Personal trainer',35,10,2), ('gym','Yoga','Yoga',12,5,3)
on conflict do nothing;
insert into public.demo_products (business,name_es,name_en,price,sort) values
 ('salon','Champú reparador','Repair shampoo',12,1), ('salon','Mascarilla','Hair mask',16,2), ('salon','Aceite capilar','Hair oil',9,3),
 ('dental','Cepillo eléctrico','Electric toothbrush',39,1), ('dental','Hilo dental','Dental floss',4,2), ('dental','Enjuague','Mouthwash',7,3),
 ('restaurant','Paella para llevar','Takeaway paella',18,1), ('restaurant','Tortilla','Spanish omelette',9,2), ('restaurant','Tarta de queso','Cheesecake',6,3),
 ('gym','Proteína','Protein powder',29,1), ('gym','Botella','Water bottle',11,2), ('gym','Toalla','Towel',9,3)
on conflict do nothing;
insert into public.demo_knowledge (business,keywords,answer,sort) values
 ('salon','parking, aparcar','Hay parking público a 2 minutos. / Public parking is 2 minutes away.',1),
 ('dental','urgencia, dolor, emergency, pain','Llámenos para una cita urgente. / Please call us for an urgent appointment.',1),
 ('restaurant','vegano, vegetarian, vegan, gluten','Tenemos opciones vegetarianas; consulta alérgenos con el personal. / We have vegetarian options; ask staff about allergens.',1),
 ('gym','cuota, mensual, membership, monthly','La cuota es de 39 € al mes. / Membership is €39 a month.',1)
on conflict do nothing;
commit;
