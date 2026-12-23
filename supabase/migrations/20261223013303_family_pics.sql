alter table public.seller_enquiries
  drop constraint seller_enquiries_pic_check,
  add constraint seller_enquiries_pic_check check(pic in ('Edmund','Lisa','Terrence','Emily'));
