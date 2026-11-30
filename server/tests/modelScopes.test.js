import { afterAll, describe, expect, it } from 'vitest';
import { Sequelize } from 'sequelize';
import { initModels } from '../models/index.js';

const sequelize = new Sequelize('postgres://demo@localhost:5432/rentsafe_test', { logging: false });
const models = initModels(sequelize);

afterAll(async () => {
  await sequelize.close();
});

describe('model secret serialization', () => {
  it('omits passwordHash by default and restores it through withSecrets', () => {
    expect(models.User.build({ passwordHash: 'x' }).toJSON()).not.toHaveProperty('passwordHash');
    expect(models.User.scope('withSecrets').build({ passwordHash: 'x' }).toJSON().passwordHash).toBe('x');
    expect(models.User.unscoped().build({ passwordHash: 'x' }).toJSON().passwordHash).toBe('x');
  });

  it('omits tokenHash by default and restores it through withSecrets', () => {
    expect(models.PasswordResetToken.build({ tokenHash: 'x' }).toJSON()).not.toHaveProperty('tokenHash');
    expect(models.PasswordResetToken.scope('withSecrets').build({ tokenHash: 'x' }).toJSON().tokenHash).toBe('x');
    expect(models.PasswordResetToken.unscoped().build({ tokenHash: 'x' }).toJSON().tokenHash).toBe('x');
  });

  it('keeps associations intact after adding scopes', () => {
    expect(models.User.associations.properties.as).toBe('properties');
    expect(models.Property.associations.landlord.as).toBe('landlord');
    expect(models.User.associations.PasswordResetTokens).toBeDefined();
    expect(models.PasswordResetToken.associations.User).toBeDefined();
    expect(models.Property.associations.savedByUsers.as).toBe('savedByUsers');
  });
});
