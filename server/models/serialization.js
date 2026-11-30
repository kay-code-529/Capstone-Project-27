// Sequelize 6 applies defaultScope to finders, but not to Model.build(...).toJSON().
// This keeps direct instance serialization consistent with the applied scope.
// A named scope that sets `includeSecrets: true` (or an unscoped model) is the
// explicit secret-inclusive path; every other scope hides the listed columns.
export function protectSerializedSecrets(model, secretAttributes) {
  model.prototype.toJSON = function toJSONWithoutScopedSecrets() {
    const plain = this.get({ plain: true });
    const scope = this.constructor._scope ?? {};
    const secretsAllowed =
      scope.includeSecrets === true || Object.keys(scope).length === 0;

    if (!secretsAllowed) {
      for (const attribute of secretAttributes) {
        delete plain[attribute];
      }
    }

    return plain;
  };

  return model;
}
