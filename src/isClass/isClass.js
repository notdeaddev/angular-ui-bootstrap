// Avoiding use of ng-class as it creates a lot of watchers when a class is to be applied to
// at most one element.
angular.module('ui.bootstrap.isClass', [])
.directive('uibIsClass', [
         '$animate',
function ($animate) {
  //                    11111111          22222222
  var ON_REGEXP = /^\s*([\s\S]+?)\s+on\s+([\s\S]+?)\s*$/;
  //                    11111111           22222222
  var IS_REGEXP = /^\s*([\s\S]+?)\s+for\s+([\s\S]+?)\s*$/;

  return {
    restrict: 'A',
    compile: function(tElement, tAttrs) {
      var groups = {};
      var onExpMatches = tAttrs.uibIsClass.match(ON_REGEXP);
      var onExp = onExpMatches[2];
      var expsStr = onExpMatches[1];
      var exps = expsStr.split(',');

      return linkFn;

      function linkFn(scope, element, attrs) {
        // The same template can be linked in several isolate scopes, with a different active element in each one
        var topScope = scope;
        while (Object.getPrototypeOf(topScope).$id) {
          topScope = Object.getPrototypeOf(topScope);
        }
        var groupId = topScope.$id;
        var group = groups[groupId] = groups[groupId] || {linkedScopes: [], instances: [], expToData: {}};

        group.linkedScopes.push(scope);
        group.instances.push({
          scope: scope,
          element: element
        });

        exps.forEach(function(exp, k) {
          addForExp(exp, scope, group);
        });

        // Not the target scope of the event, which can be an ancestor
        scope.$on('$destroy', function() {
          removeScope(scope, group);
          if (!group.linkedScopes.length) {
            delete groups[groupId];
          }
        });
      }

      function addForExp(exp, scope, group) {
        var instances = group.instances;
        var expToData = group.expToData;
        var matches = exp.match(IS_REGEXP);
        var clazz = scope.$eval(matches[1]);
        var compareWithExp = matches[2];
        var data = expToData[exp];
        if (!data) {
          var watchFn = function(compareWithVal) {
            var newActivated = null;
            instances.some(function(instance) {
              var thisVal = instance.scope.$eval(onExp);
              if (thisVal === compareWithVal) {
                newActivated = instance;
                return true;
              }
            });
            if (data.lastActivated !== newActivated) {
              if (data.lastActivated) {
                $animate.removeClass(data.lastActivated.element, clazz);
              }
              if (newActivated) {
                $animate.addClass(newActivated.element, clazz);
              }
              data.lastActivated = newActivated;
            }
          };
          expToData[exp] = data = {
            lastActivated: null,
            scope: scope,
            watchFn: watchFn,
            compareWithExp: compareWithExp,
            watcher: scope.$watch(compareWithExp, watchFn)
          };
        }
        data.watchFn(scope.$eval(compareWithExp));
      }

      function removeScope(removedScope, group) {
        var linkedScopes = group.linkedScopes;
        var index = linkedScopes.indexOf(removedScope);
        linkedScopes.splice(index, 1);
        group.instances.splice(index, 1);
        if (linkedScopes.length) {
          var newWatchScope = linkedScopes[0];
          angular.forEach(group.expToData, function(data) {
            if (data.scope === removedScope) {
              data.watcher = newWatchScope.$watch(data.compareWithExp, data.watchFn);
              data.scope = newWatchScope;
            }
          });
        }
      }
    }
  };
}]);