import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { denunciaSchema, mensajeChatSchema, motivoSchema } from './moderacion';

const UUID = '3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f';

describe('motivoSchema', () => {
  it('exige al menos 5 caracteres sin contar espacios', () => {
    assert.equal(motivoSchema.safeParse('   abc   ').success, false);
    assert.equal(motivoSchema.safeParse('  spam  repetido ').data, 'spam  repetido');
  });

  it('rechaza motivos de más de 500 caracteres', () => {
    assert.equal(motivoSchema.safeParse('a'.repeat(501)).success, false);
  });
});

describe('denunciaSchema', () => {
  it('acepta una denuncia válida', () => {
    assert.ok(denunciaSchema.safeParse({ tipo: 'publicacion', objetoId: UUID, motivo: 'Contenido ofensivo' }).success);
  });

  it('rechaza tipos desconocidos e ids que no son uuid', () => {
    assert.equal(denunciaSchema.safeParse({ tipo: 'usuario', objetoId: UUID, motivo: 'Contenido ofensivo' }).success, false);
    assert.equal(denunciaSchema.safeParse({ tipo: 'recurso', objetoId: '1', motivo: 'Contenido ofensivo' }).success, false);
  });
});

describe('mensajeChatSchema', () => {
  it('rechaza mensajes vacíos o muy largos', () => {
    assert.equal(mensajeChatSchema.safeParse({ asignaturaId: UUID, contenido: '   ' }).success, false);
    assert.equal(mensajeChatSchema.safeParse({ asignaturaId: UUID, contenido: 'x'.repeat(1001) }).success, false);
    assert.ok(mensajeChatSchema.safeParse({ asignaturaId: UUID, contenido: 'Hola' }).success);
  });
});
