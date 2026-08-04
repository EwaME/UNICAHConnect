ALTER TABLE "categorias" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "producto_etiqueta_relaciones" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "producto_etiquetas" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "producto_imagenes" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "producto_opciones" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "producto_relacionados" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "productos" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "blog_categorias" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "blog_post_tags" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "blog_posts" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "blog_relacionados" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "blog_tags" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "galeria" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "clientes" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "cotizaciones" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "mensajes_contacto" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "solicitud_adjuntos" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "solicitudes" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "testimonios" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "configuracion" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "faq" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "redirecciones_seo" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "categorias" CASCADE;--> statement-breakpoint
DROP TABLE "producto_etiqueta_relaciones" CASCADE;--> statement-breakpoint
DROP TABLE "producto_etiquetas" CASCADE;--> statement-breakpoint
DROP TABLE "producto_imagenes" CASCADE;--> statement-breakpoint
DROP TABLE "producto_opciones" CASCADE;--> statement-breakpoint
DROP TABLE "producto_relacionados" CASCADE;--> statement-breakpoint
DROP TABLE "productos" CASCADE;--> statement-breakpoint
DROP TABLE "blog_categorias" CASCADE;--> statement-breakpoint
DROP TABLE "blog_post_tags" CASCADE;--> statement-breakpoint
DROP TABLE "blog_posts" CASCADE;--> statement-breakpoint
DROP TABLE "blog_relacionados" CASCADE;--> statement-breakpoint
DROP TABLE "blog_tags" CASCADE;--> statement-breakpoint
DROP TABLE "galeria" CASCADE;--> statement-breakpoint
DROP TABLE "clientes" CASCADE;--> statement-breakpoint
DROP TABLE "cotizaciones" CASCADE;--> statement-breakpoint
DROP TABLE "mensajes_contacto" CASCADE;--> statement-breakpoint
DROP TABLE "solicitud_adjuntos" CASCADE;--> statement-breakpoint
DROP TABLE "solicitudes" CASCADE;--> statement-breakpoint
DROP TABLE "testimonios" CASCADE;--> statement-breakpoint
DROP TABLE "configuracion" CASCADE;--> statement-breakpoint
DROP TABLE "faq" CASCADE;--> statement-breakpoint
DROP TABLE "redirecciones_seo" CASCADE;--> statement-breakpoint
ALTER TABLE "perfiles" ALTER COLUMN "nombres" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "perfiles" ALTER COLUMN "apellidos" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "correo_institucional" text NOT NULL;--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "numero_cuenta" text;--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "carrera" text;--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "año_academico" integer;--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "biografia" text;--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "campus" text DEFAULT 'Dios Espíritu Santo' NOT NULL;--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "rol" text DEFAULT 'estudiante' NOT NULL;--> statement-breakpoint
ALTER TABLE "perfiles" ADD CONSTRAINT "perfiles_correo_institucional_unique" UNIQUE("correo_institucional");--> statement-breakpoint
DROP TYPE "public"."mensaje_estado";--> statement-breakpoint
DROP TYPE "public"."solicitud_estado";