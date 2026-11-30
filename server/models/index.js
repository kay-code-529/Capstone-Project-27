import { DataTypes } from 'sequelize';
import { getSequelize } from '../config/database.js';
import defineUser from './user.js';
import definePasswordResetToken from './passwordResetToken.js';
import defineProperty from './property.js';
import defineMediaAsset from './mediaAsset.js';
import defineInspection from './inspection.js';
import defineTrustAssessment from './trustAssessment.js';
import defineDuplicateFlag from './duplicateFlag.js';
import defineReview from './review.js';
import defineViewingRequest from './viewingRequest.js';
import defineSavedProperty from './savedProperty.js';
import defineReport from './report.js';
import defineNotification from './notification.js';
import defineEscrowSimulation from './escrowSimulation.js';
import definePolicySetting from './policySetting.js';
import defineAuditLog from './auditLog.js';

export function initModels(sequelize) {
  const models = {
    User: defineUser(sequelize, DataTypes),
    PasswordResetToken: definePasswordResetToken(sequelize, DataTypes),
    Property: defineProperty(sequelize, DataTypes),
    MediaAsset: defineMediaAsset(sequelize, DataTypes),
    Inspection: defineInspection(sequelize, DataTypes),
    TrustAssessment: defineTrustAssessment(sequelize, DataTypes),
    DuplicateFlag: defineDuplicateFlag(sequelize, DataTypes),
    Review: defineReview(sequelize, DataTypes),
    ViewingRequest: defineViewingRequest(sequelize, DataTypes),
    SavedProperty: defineSavedProperty(sequelize, DataTypes),
    Report: defineReport(sequelize, DataTypes),
    Notification: defineNotification(sequelize, DataTypes),
    EscrowSimulation: defineEscrowSimulation(sequelize, DataTypes),
    PolicySetting: definePolicySetting(sequelize, DataTypes),
    AuditLog: defineAuditLog(sequelize, DataTypes),
  };

  const { User, Property, PasswordResetToken, MediaAsset, Inspection, TrustAssessment, DuplicateFlag, Review, ViewingRequest, SavedProperty, Report, Notification, EscrowSimulation, AuditLog } = models;

  User.hasMany(PasswordResetToken, { foreignKey: 'userId' });
  PasswordResetToken.belongsTo(User, { foreignKey: 'userId' });

  User.hasMany(Property, { as: 'properties', foreignKey: 'landlordId' });
  Property.belongsTo(User, { as: 'landlord', foreignKey: 'landlordId' });

  Property.hasMany(MediaAsset, { as: 'mediaAssets', foreignKey: 'propertyId' });
  MediaAsset.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  User.hasMany(MediaAsset, { as: 'uploadedMedia', foreignKey: 'uploaderId' });
  MediaAsset.belongsTo(User, { as: 'uploader', foreignKey: 'uploaderId' });

  Property.hasMany(Inspection, { as: 'inspections', foreignKey: 'propertyId' });
  Inspection.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  User.hasMany(Inspection, { as: 'assignedInspections', foreignKey: 'inspectorId' });
  Inspection.belongsTo(User, { as: 'inspector', foreignKey: 'inspectorId' });

  Property.hasMany(TrustAssessment, { as: 'trustAssessments', foreignKey: 'propertyId' });
  TrustAssessment.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  User.hasMany(TrustAssessment, { as: 'trustAssessments', foreignKey: 'actorId' });
  TrustAssessment.belongsTo(User, { as: 'actor', foreignKey: 'actorId' });

  Property.hasMany(DuplicateFlag, { as: 'duplicateFlags', foreignKey: 'propertyId' });
  DuplicateFlag.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  Property.hasMany(DuplicateFlag, { as: 'matchedDuplicateFlags', foreignKey: 'matchedPropertyId' });
  DuplicateFlag.belongsTo(Property, { as: 'matchedProperty', foreignKey: 'matchedPropertyId' });
  User.hasMany(DuplicateFlag, { as: 'resolvedDuplicates', foreignKey: 'resolverId' });
  DuplicateFlag.belongsTo(User, { as: 'resolver', foreignKey: 'resolverId' });

  Property.hasMany(Review, { as: 'reviews', foreignKey: 'propertyId' });
  Review.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  User.hasMany(Review, { as: 'reviews', foreignKey: 'userId' });
  Review.belongsTo(User, { as: 'author', foreignKey: 'userId' });

  Property.hasMany(ViewingRequest, { as: 'viewingRequests', foreignKey: 'propertyId' });
  ViewingRequest.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  User.hasMany(ViewingRequest, { as: 'viewingRequests', foreignKey: 'renterId' });
  ViewingRequest.belongsTo(User, { as: 'renter', foreignKey: 'renterId' });

  User.belongsToMany(Property, {
    as: 'savedProperties',
    through: SavedProperty,
    foreignKey: 'userId',
    otherKey: 'propertyId',
  });
  Property.belongsToMany(User, {
    as: 'savedByUsers',
    through: SavedProperty,
    foreignKey: 'propertyId',
    otherKey: 'userId',
  });

  Property.hasMany(Report, { as: 'reports', foreignKey: 'propertyId' });
  Report.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  User.hasMany(Report, { as: 'reports', foreignKey: 'reporterId' });
  Report.belongsTo(User, { as: 'reporter', foreignKey: 'reporterId' });

  User.hasMany(Notification, { as: 'notifications', foreignKey: 'userId' });
  Notification.belongsTo(User, { as: 'user', foreignKey: 'userId' });

  Property.hasMany(EscrowSimulation, { as: 'escrowSimulations', foreignKey: 'propertyId' });
  EscrowSimulation.belongsTo(Property, { as: 'property', foreignKey: 'propertyId' });
  User.hasMany(EscrowSimulation, { as: 'escrowSimulations', foreignKey: 'renterId' });
  EscrowSimulation.belongsTo(User, { as: 'renter', foreignKey: 'renterId' });

  User.hasMany(AuditLog, { as: 'auditLogs', foreignKey: 'actorId' });
  AuditLog.belongsTo(User, { as: 'actor', foreignKey: 'actorId' });

  return models;
}

const sequelize = getSequelize();

export const models = sequelize ? initModels(sequelize) : null;

export default models;
