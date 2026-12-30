angular.module('ui.bootstrap.alert', [])

.controller('UibAlertController', ['$scope', '$element', '$attrs', '$interpolate', '$timeout', function($scope, $element, $attrs, $interpolate, $timeout) {
  $scope.closeable = !!$attrs.close;
  $element.addClass('alert');
  $attrs.$set('role', 'alert');
  if ($scope.closeable) {
    $element.addClass('alert-dismissible');
  }

  var dismissOnTimeout = angular.isDefined($attrs.dismissOnTimeout) ?
    $interpolate($attrs.dismissOnTimeout)($scope.$parent) : null;

  if (dismissOnTimeout) {
    var dismissTimeout = $timeout(function() {
      $scope.close();
    }, parseInt(dismissOnTimeout, 10));

    // Do not close twice: it could close another alert, for example with close="alerts.splice($index, 1)".
    // An alert that is destroyed for another reason, like a change of view, still closes after its timeout.
    var close = $scope.close, closed;
    $scope.close = function(locals) {
      closed = true;
      return close(locals);
    };
    $scope.$on('$destroy', function() {
      if (closed) {
        $timeout.cancel(dismissTimeout);
      }
    });
  }
}])

.directive('uibAlert', function() {
  return {
    controller: 'UibAlertController',
    controllerAs: 'alert',
    restrict: 'A',
    templateUrl: function(element, attrs) {
      return attrs.templateUrl || 'uib/template/alert/alert.html';
    },
    transclude: true,
    scope: {
      close: '&'
    }
  };
});
