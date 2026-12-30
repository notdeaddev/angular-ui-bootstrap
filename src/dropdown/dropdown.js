angular.module('ui.bootstrap.dropdown', ['ui.bootstrap.multiMap', 'ui.bootstrap.position', 'ui.bootstrap.trustedHtml'])

.constant('uibDropdownConfig', {
  appendToOpenClass: 'uib-dropdown-open',
  openClass: 'open'
})

.service('uibDropdownService', ['$document', '$rootScope', '$$multiMap', function($document, $rootScope, $$multiMap) {
  var openScope = null;
  var openedContainers = $$multiMap.createNew();

  this.isOnlyOpen = function(dropdownScope, appendTo) {
    var openedDropdowns = appendTo && openedContainers.get(appendTo[0]);
    if (openedDropdowns) {
      var openDropdown = openedDropdowns.reduce(function(toClose, dropdown) {
        if (dropdown.scope === dropdownScope) {
          return dropdown;
        }

        return toClose;
      }, {});
      if (openDropdown) {
        return openedDropdowns.length === 1;
      }
    }

    return false;
  };

  this.open = function(dropdownScope, element, appendTo) {
    if (!openScope) {
      $document.on('click', closeDropdown);
      $document.on('keydown', this.keybindFilter);
    }

    if (openScope && openScope !== dropdownScope) {
      openScope.isOpen = false;
    }

    openScope = dropdownScope;

    if (!appendTo) {
      return;
    }

    var openedDropdowns = openedContainers.get(appendTo[0]);
    if (openedDropdowns) {
      var openedScopes = openedDropdowns.map(function(dropdown) {
        return dropdown.scope;
      });
      if (openedScopes.indexOf(dropdownScope) === -1) {
        openedContainers.put(appendTo[0], {
          scope: dropdownScope
        });
      }
    } else {
      openedContainers.put(appendTo[0], {
        scope: dropdownScope
      });
    }
  };

  this.close = function(dropdownScope, element, appendTo) {
    if (openScope === dropdownScope) {
      $document.off('click', closeDropdown);
      $document.off('keydown', this.keybindFilter);
      openScope = null;
    }

    if (!appendTo) {
      return;
    }

    var openedDropdowns = openedContainers.get(appendTo[0]);
    if (openedDropdowns) {
      var dropdownToClose = openedDropdowns.reduce(function(toClose, dropdown) {
        if (dropdown.scope === dropdownScope) {
          return dropdown;
        }

        return toClose;
      }, {});
      if (dropdownToClose) {
        openedContainers.remove(appendTo[0], dropdownToClose);
      }
    }
  };

  // The path of the event has the elements that another handler of the click removed from the page
  function isClickInside(evt, elem) {
    var event = evt.originalEvent || evt;
    return elem.contains(evt.target) || !!event.composedPath && event.composedPath().indexOf(elem) !== -1;
  }

  var closeDropdown = function(evt) {
    // This method may still be called during the same mouse event that
    // unbound this event handler. So check openScope before proceeding.
    if (!openScope || !openScope.isOpen) { return; }

    if (evt && openScope.getAutoClose() === 'disabled') { return; }

    if (evt && evt.which === 3) { return; }

    var toggleElement = openScope.getToggleElement();
    if (evt && toggleElement && isClickInside(evt, toggleElement[0])) {
      return;
    }

    var dropdownElement = openScope.getDropdownElement();
    if (evt && openScope.getAutoClose() === 'outsideClick' &&
      dropdownElement && isClickInside(evt, dropdownElement[0])) {
      return;
    }

    // Do not take the focus from another element that the click gave it to, like a text field, unless it is in a menu
    var focused = $document[0].activeElement;
    var element = openScope.getElement()[0];
    var isInMenu = dropdownElement && dropdownElement[0].contains(focused) ||
      element.contains(focused) && (!dropdownElement || focused.closest('.dropdown-menu'));
    if (!evt || !focused || !focused.contains(evt.target) || focused.contains(element) || isInMenu) {
      openScope.focusToggleElement();
    }
    openScope.isOpen = false;

    if (!$rootScope.$$phase) {
      openScope.$apply();
    }
  };

  this.keybindFilter = function(evt) {
    if (!openScope) {
      // see this.close as ESC could have been pressed which kills the scope so we can not proceed
      return;
    }

    var dropdownElement = openScope.getDropdownElement();
    var toggleElement = openScope.getToggleElement();
    var dropdownElementTargeted = dropdownElement && dropdownElement[0].contains(evt.target);
    var toggleElementTargeted = toggleElement && toggleElement[0].contains(evt.target);
    if (evt.which === 27) {
      evt.stopPropagation();
      openScope.focusToggleElement();
      closeDropdown();
    } else if (openScope.isKeynavEnabled() && [38, 40].indexOf(evt.which) !== -1 && openScope.isOpen && (dropdownElementTargeted || toggleElementTargeted)) {
      evt.preventDefault();
      evt.stopPropagation();
      openScope.focusDropdownEntry(evt.which);
    }
  };
}])

.controller('UibDropdownController', ['$scope', '$element', '$attrs', '$parse', 'uibDropdownConfig', 'uibDropdownService', '$animate', '$uibPosition', '$document', '$compile', '$templateRequest', '$$uibTrustedHtml', function($scope, $element, $attrs, $parse, dropdownConfig, uibDropdownService, $animate, $position, $document, $compile, $templateRequest, $$uibTrustedHtml) {
  var self = this,
    scope = $scope.$new(), // create a child scope so we are not polluting original one
    templateScope,
    appendToOpenClass = dropdownConfig.appendToOpenClass,
    openClass = dropdownConfig.openClass,
    getIsOpen,
    setIsOpen = angular.noop,
    toggleInvoker = $attrs.onToggle ? $parse($attrs.onToggle) : angular.noop,
    keynavEnabled = false,
    openIn = null,
    body = $document.find('body').eq(0); // <foreignObject> can have a body too

  $element.addClass('dropdown');

  this.init = function() {
    if ($attrs.isOpen) {
      getIsOpen = $parse($attrs.isOpen);
      setIsOpen = getIsOpen.assign;

      $scope.$watch(getIsOpen, function(value) {
        scope.isOpen = !!value;
      });
    }

    keynavEnabled = angular.isDefined($attrs.keyboardNav);
  };

  this.toggle = function(open) {
    scope.isOpen = arguments.length ? !!open : !scope.isOpen;
    if (angular.isFunction(setIsOpen)) {
      setIsOpen(scope, scope.isOpen);
    }

    return scope.isOpen;
  };

  // Allow other directives to watch status
  this.isOpen = function() {
    return scope.isOpen;
  };

  scope.getToggleElement = function() {
    return self.toggleElement;
  };

  scope.getAutoClose = function() {
    return $attrs.autoClose || 'always'; //or 'outsideClick' or 'disabled'
  };

  scope.getElement = function() {
    return $element;
  };

  scope.isKeynavEnabled = function() {
    return keynavEnabled;
  };

  scope.focusDropdownEntry = function(keyCode) {
    var elems = self.dropdownMenu ? //If append to body is used.
      angular.element(self.dropdownMenu).find('a') :
      $element.find('ul').eq(0).find('a');

    switch (keyCode) {
      case 40: {
        if (!angular.isNumber(self.selectedOption)) {
          self.selectedOption = 0;
        } else {
          self.selectedOption = Math.min(self.selectedOption + 1, elems.length - 1);
        }
        break;
      }
      case 38: {
        if (!angular.isNumber(self.selectedOption)) {
          self.selectedOption = elems.length - 1;
        } else {
          self.selectedOption = Math.max(Math.min(self.selectedOption, elems.length) - 1, 0);
        }
        break;
      }
    }
    if (elems.length) {
      elems[self.selectedOption].focus();
    }
  };

  scope.getDropdownElement = function() {
    // A template can have comments beside the menu
    var elems = Array.prototype.filter.call(self.dropdownMenu || [], function(node) {
      return node.nodeType === 1;
    });
    return elems.length ? angular.element(elems) : null;
  };

  scope.focusToggleElement = function() {
    if (self.toggleElement) {
      self.toggleElement[0].focus();
    }
  };

  function removeDropdownMenu() {
    $element.append(self.dropdownMenu);
  }

  scope.$on('$destroy', function() {
    if (openIn && uibDropdownService.isOnlyOpen($scope, openIn)) {
      openIn.removeClass(appendToOpenClass);
    }
    uibDropdownService.close(scope, $element, openIn);
  });

  scope.$watch('isOpen', function(isOpen, wasOpen) {
    var appendTo = null,
      appendToBody = false;

    if (angular.isDefined($attrs.dropdownAppendTo)) {
      var appendToEl = $parse($attrs.dropdownAppendTo)(scope);
      if (appendToEl) {
        appendTo = angular.element(appendToEl);
      }
    }

    if (angular.isDefined($attrs.dropdownAppendToBody)) {
      var appendToBodyValue = $parse($attrs.dropdownAppendToBody)(scope);
      if (appendToBodyValue !== false) {
        appendToBody = true;
      }
    }

    if (appendToBody && !appendTo) {
      appendTo = body;
    }

    if (appendTo && self.dropdownMenu) {
      if (isOpen) {
        appendTo.append(self.dropdownMenu);
        $element.on('$destroy', removeDropdownMenu);
      } else {
        $element.off('$destroy', removeDropdownMenu);
        removeDropdownMenu();
      }
    }

    function positionMenu() {
      var menu = scope.getDropdownElement();
      if (!appendTo || !menu) {
        return;
      }

      var pos = $position.positionElements($element, menu, 'bottom-left', true);
      // At the top left, so that the menu does not add a scrollbar to the page while it is measured
      menu.css({ display: isOpen ? 'block' : 'none', top: '0px', left: '0px' });

      // The menu is relative to its closest ancestor with a position or a transform, inside of its border, and scrolls with it.
      // offsetParent is this element, but it can also be a body that has neither of them.
      var html = $document[0].documentElement;
      var container = menu[0].offsetParent || html;
      if (container === body[0]) {
        var bodyStyle = window.getComputedStyle(container);
        if (bodyStyle.position === 'static' && bodyStyle.transform === 'none') {
          container = html;
        }
      }

      if (container !== html) {
        var offset = $position.offset(container);
        pos.top -= offset.top + container.clientTop;
        pos.left -= offset.left + container.clientLeft;
        // In quirks mode, the scroll position of the body is the one of the window
        if (container !== $document[0].scrollingElement) {
          pos.top += container.scrollTop;
          pos.left += container.scrollLeft;
        }
      }

      var rightalign = menu.hasClass('dropdown-menu-right');
      menu.css({
        top: pos.top + 'px',
        left: rightalign ? 'auto' : pos.left + 'px',
        right: 'auto'
      });
      // The final position can add a scrollbar
      if (rightalign) {
        menu.css('right', container.clientWidth - (pos.left + $element.prop('offsetWidth')) + 'px');
      }
    }

    positionMenu();

    var openContainer = appendTo ? appendTo : $element;
    var dropdownOpenClass = appendTo ? appendToOpenClass : openClass;
    var hasOpenClass = openContainer.hasClass(dropdownOpenClass);
    var isOnlyOpen = uibDropdownService.isOnlyOpen($scope, appendTo);

    function invokeToggle() {
      if (angular.isDefined(isOpen) && isOpen !== wasOpen) {
        toggleInvoker($scope, { open: !!isOpen });
      }
    }

    if (hasOpenClass === !isOpen) {
      var toggleClass;
      if (appendTo) {
        toggleClass = !isOnlyOpen ? 'addClass' : 'removeClass';
      } else {
        toggleClass = isOpen ? 'addClass' : 'removeClass';
      }
      $animate[toggleClass](openContainer, dropdownOpenClass).then(invokeToggle);
    } else if (appendTo && isOpen) {
      // The container still has the class of another dropdown, which closes after this one opens
      scope.$evalAsync(invokeToggle);
    }

    if (isOpen) {
      if (self.dropdownMenuTemplateUrl) {
        $templateRequest(self.dropdownMenuTemplateUrl).then(function(tplContent) {
          // It may be closed, or closed and opened again, since the request
          if (!scope.isOpen || scope.$$destroyed || templateScope) {
            return;
          }

          templateScope = scope.$new();
          $compile($$uibTrustedHtml(tplContent.trim()))(templateScope, function(dropdownElement) {
            var newEl = dropdownElement;
            self.dropdownMenu.replaceWith(newEl);
            self.dropdownMenu = newEl;
            positionMenu();
          });
        });
      }

      scope.focusToggleElement();
      uibDropdownService.open(scope, $element, appendTo);
      openIn = appendTo;
    } else {
      uibDropdownService.close(scope, $element, appendTo);
      openIn = null;
      if (self.dropdownMenuTemplateUrl) {
        if (templateScope) {
          templateScope.$destroy();
          templateScope = null;
        }
        var newEl = angular.element('<ul></ul>').addClass('dropdown-menu');
        // jQuery would replace each node of the template with a copy
        self.dropdownMenu.eq(0).replaceWith(newEl);
        self.dropdownMenu.remove();
        self.dropdownMenu = newEl;
      }

      self.selectedOption = null;
    }

    if (angular.isFunction(setIsOpen)) {
      setIsOpen($scope, isOpen);
    }
  });
}])

.directive('uibDropdown', function() {
  return {
    controller: 'UibDropdownController',
    link: function(scope, element, attrs, dropdownCtrl) {
      dropdownCtrl.init();
    }
  };
})

.directive('uibDropdownMenu', function() {
  return {
    restrict: 'A',
    require: '?^uibDropdown',
    link: function(scope, element, attrs, dropdownCtrl) {
      if (!dropdownCtrl || angular.isDefined(attrs.dropdownNested)) {
        return;
      }

      element.addClass('dropdown-menu');

      var tplUrl = attrs.templateUrl;
      if (tplUrl) {
        dropdownCtrl.dropdownMenuTemplateUrl = tplUrl;
      }

      // The menus may have an ng-if, which destroys their scope before the animation that removes the element.
      // A template replaces the element, so then the dropdown keeps the menu.
      var menus = dropdownCtrl.dropdownMenus = dropdownCtrl.dropdownMenus || [];
      if (!dropdownCtrl.dropdownMenu || !dropdownCtrl.dropdownMenuTemplateUrl && menus.indexOf(dropdownCtrl.dropdownMenu) === -1) {
        dropdownCtrl.dropdownMenu = element;
      }

      if (tplUrl) {
        return;
      }

      var removeMenu = function() {
        var index = menus.indexOf(element);
        if (index !== -1) {
          menus.splice(index, 1);
        }
      };

      menus.push(element);
      scope.$on('$destroy', removeMenu);
      element.on('$destroy', function() {
        removeMenu();
        if (dropdownCtrl.dropdownMenu === element) {
          dropdownCtrl.dropdownMenu = menus[0] || null;
        }
      });
    }
  };
})

.directive('uibDropdownToggle', function() {
  return {
    require: '?^uibDropdown',
    link: function(scope, element, attrs, dropdownCtrl) {
      if (!dropdownCtrl) {
        return;
      }

      element.addClass('dropdown-toggle');

      dropdownCtrl.toggleElement = element;

      var toggleDropdown = function(event) {
        event.preventDefault();

        if (!element.hasClass('disabled') && !attrs.disabled) {
          scope.$apply(function() {
            dropdownCtrl.toggle();
          });
        }
      };

      element.on('click', toggleDropdown);

      // WAI-ARIA
      element.attr({ 'aria-haspopup': true, 'aria-expanded': false });
      scope.$watch(dropdownCtrl.isOpen, function(isOpen) {
        element.attr('aria-expanded', !!isOpen);
      });

      scope.$on('$destroy', function() {
        element.off('click', toggleDropdown);
      });
    }
  };
});
