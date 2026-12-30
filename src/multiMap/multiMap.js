angular.module('ui.bootstrap.multiMap', [])
/**
 * A helper, internal data structure that stores all references attached to key
 */
  .factory('$$multiMap', function() {
    return {
      createNew: function() {
        var keys = []; // of any type, also elements
        var values = [];

        return {
          entries: function() {
            return keys.map(function(key, idx) {
              return {
                key: key,
                value: values[idx]
              };
            });
          },
          get: function(key) {
            return values[keys.indexOf(key)];
          },
          hasKey: function(key) {
            return keys.indexOf(key) !== -1;
          },
          keys: function() {
            return keys.slice();
          },
          put: function(key, value) {
            if (!this.hasKey(key)) {
              keys.push(key);
              values.push([]);
            }

            this.get(key).push(value);
          },
          remove: function(key, value) {
            var keyIdx = keys.indexOf(key);

            if (keyIdx === -1) {
              return;
            }

            var idx = values[keyIdx].indexOf(value);

            if (idx !== -1) {
              values[keyIdx].splice(idx, 1);
            }

            if (!values[keyIdx].length) {
              keys.splice(keyIdx, 1);
              values.splice(keyIdx, 1);
            }
          }
        };
      }
    };
  });
