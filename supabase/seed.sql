insert into categories (name, slug) values
('Coaching', 'coaching'),
('Nutrition', 'nutrition'),
('Yoga', 'yoga'),
('Massage', 'massage'),
('Therapy', 'therapy'),
('Fitness', 'fitness')
on conflict (slug) do nothing;
