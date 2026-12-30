angular.module('ui.bootstrap.trustedHtml', [])

/**
 * Prepares the HTML of a template for `angular.element(html)`, `element.append(html)` and `$compile(html)`.
 * On a page with Trusted Types, AngularJS 1.10 turns it into the object that the browser requires. In all other
 * cases, it stays a string. The HTML is not checked, so do not use it for anything but templates.
 */
  .factory('$$uibTrustedHtml', ['$injector', function($injector) {
    return $injector.has('$$trustedTypes') ? $injector.get('$$trustedTypes').elementHtml : angular.identity;
  }]);
