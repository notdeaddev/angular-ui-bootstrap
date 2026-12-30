describe('uib-dropdown', function() {
  var $animate, $compile, $rootScope, $document, $templateCache, dropdownConfig, element, $browser, $log;

  beforeEach(module('ngAnimateMock'));
  beforeEach(module('ui.bootstrap.dropdown'));

  beforeEach(inject(function(_$animate_, _$compile_, _$rootScope_, _$document_, _$templateCache_, uibDropdownConfig, _$browser_, _$log_) {
    $animate = _$animate_;
    $compile = _$compile_;
    $rootScope = _$rootScope_;
    $document = _$document_;
    $templateCache = _$templateCache_;
    dropdownConfig = uibDropdownConfig;
    $browser = _$browser_;
    $log = _$log_;
  }));

  afterEach(function() {
    element.remove();
  });

  var clickDropdownToggle = function(elm) {
    elm = elm || element;
    elm.find('a[uib-dropdown-toggle]').click();
  };

  var triggerKeyDown = function (element, keyCode) {
    var e = $.Event('keydown');
    spyOn(e, 'stopPropagation');
    e.stopPropagation.and.callThrough();
    e.which = keyCode;
    element.trigger(e);
    return e;
  };

  describe('basic', function() {
    function dropdown() {
      return $compile('<li uib-dropdown><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li><a href>Hello</a></li></ul></li>')($rootScope);
    }

    beforeEach(function() {
      element = dropdown();
    });

    it('should toggle on `a` click', function() {
      expect(element).not.toHaveClass(dropdownConfig.openClass);
      clickDropdownToggle();
      expect(element).toHaveClass(dropdownConfig.openClass);
      clickDropdownToggle();
      expect(element).not.toHaveClass(dropdownConfig.openClass);
    });

    it('should toggle when an option is clicked', function() {
      $document.find('body').append(element);
      expect(element).not.toHaveClass(dropdownConfig.openClass);
      clickDropdownToggle();
      expect(element).toHaveClass(dropdownConfig.openClass);

      var optionEl = element.find('ul > li').eq(0).find('a').eq(0);
      optionEl.click();
      expect(element).not.toHaveClass(dropdownConfig.openClass);
    });

    it('should close on document click', function() {
      clickDropdownToggle();
      expect(element).toHaveClass(dropdownConfig.openClass);
      $document.click();
      expect(element).not.toHaveClass(dropdownConfig.openClass);
    });

    it('should not take the focus from the element that is clicked', function() {
      element = angular.element('<div tabindex="-1"><input></div>').append(element);
      $document.find('body').append(element);
      var toggle = element.find('[uib-dropdown-toggle]');
      var input = element.find('input');

      clickDropdownToggle();
      input.focus().click();
      expect(input).toHaveFocus();
      expect(toggle.parent()).not.toHaveClass(dropdownConfig.openClass);

      clickDropdownToggle();
      element.focus().click();
      expect(toggle).toHaveFocus();
    });

    it('should not take the focus from a text field beside the toggle, but take it from the menu', function() {
      element = $compile('<div><div uib-dropdown><input id="beside"><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li><a href>Hello</a></li></ul>' +
        '<div class="dropdown-menu"><input id="other-menu"></div></div>' +
        '<div uib-dropdown><a href uib-dropdown-toggle></a><ul><li><a href id="no-directive">Hello</a></li></ul></div></div>')($rootScope);
      $document.find('body').append(element);
      var toggles = element.find('[uib-dropdown-toggle]');

      toggles.eq(0).click();
      element.find('#beside').focus().click();
      expect(element.find('#beside')).toHaveFocus();
      expect(toggles.eq(0).parent()).not.toHaveClass(dropdownConfig.openClass);

      ['ul a', '#other-menu'].forEach(function(selector) {
        toggles.eq(0).click();
        element.find(selector).eq(0).focus().click();
        expect(toggles.eq(0)).toHaveFocus();
      });

      toggles.eq(1).click();
      element.find('#no-directive').focus().click();
      expect(toggles.eq(1)).toHaveFocus();
    });

    it('should close on escape key & focus toggle element', function() {
      var dropdownMenu = element.find('[uib-dropdown-menu]');
      $document.find('body').append(element);
      clickDropdownToggle();
      var event = triggerKeyDown(dropdownMenu, 27);
      expect(element).not.toHaveClass(dropdownConfig.openClass);
      expect(element.find('a')).toHaveFocus();
      expect(event.stopPropagation).toHaveBeenCalled();
    });

    it('should not close on backspace key', function() {
      clickDropdownToggle();
      triggerKeyDown(element, 8);
      expect(element).toHaveClass(dropdownConfig.openClass);
    });

    it('should not close on right click', function() {
      clickDropdownToggle();
      element.find('ul a').trigger({
        type: 'mousedown',
        which: 3
      });
      expect(element).toHaveClass(dropdownConfig.openClass);
    });

    it('should only allow one dropdown to be open at once', function() {
      var elm1 = dropdown();
      var elm2 = dropdown();
      expect(elm1).not.toHaveClass(dropdownConfig.openClass);
      expect(elm2).not.toHaveClass(dropdownConfig.openClass);

      clickDropdownToggle(elm1);
      expect(elm1).toHaveClass(dropdownConfig.openClass);
      expect(elm2).not.toHaveClass(dropdownConfig.openClass);

      clickDropdownToggle(elm2);
      expect(elm1).not.toHaveClass(dropdownConfig.openClass);
      expect(elm2).toHaveClass(dropdownConfig.openClass);
    });

    it('should not toggle if the element has `disabled` class', function() {
      var elm = $compile('<li uib-dropdown><a class="disabled" uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
      clickDropdownToggle( elm );
      expect(elm).not.toHaveClass(dropdownConfig.openClass);
    });

    it('should not toggle if the element is disabled', function() {
      var elm = $compile('<li uib-dropdown><button disabled="disabled" uib-dropdown-toggle></button><ul><li>Hello</li></ul></li>')($rootScope);
      elm.find('button').click();
      expect(elm).not.toHaveClass(dropdownConfig.openClass);
    });

    it('should not toggle if the element has `ng-disabled` as true', function() {
      $rootScope.isdisabled = true;
      var elm = $compile('<li uib-dropdown><div ng-disabled="isdisabled" uib-dropdown-toggle></div><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
      $rootScope.$digest();
      elm.find('div').click();
      expect(elm).not.toHaveClass(dropdownConfig.openClass);

      $rootScope.isdisabled = false;
      $rootScope.$digest();
      elm.find('div').click();
      expect(elm).toHaveClass(dropdownConfig.openClass);
    });

    it('should unbind events on scope destroy', function() {
      var $scope = $rootScope.$new();
      var elm = $compile('<li uib-dropdown><button ng-disabled="isdisabled" uib-dropdown-toggle></button><ul uib-dropdown-menu><li>Hello</li></ul></li>')($scope);
      $scope.$digest();

      var buttonEl = elm.find('button');
      buttonEl.click();
      expect(elm).toHaveClass(dropdownConfig.openClass);
      buttonEl.click();
      expect(elm).not.toHaveClass(dropdownConfig.openClass);

      $scope.$destroy();
      buttonEl.click();
      expect(elm).not.toHaveClass(dropdownConfig.openClass);
    });

    // issue 270
    it('executes other document click events normally', function() {
      var checkboxEl = $compile('<input type="checkbox" ng-click="clicked = true" />')($rootScope);
      $rootScope.$digest();

      expect(element).not.toHaveClass(dropdownConfig.openClass);
      expect($rootScope.clicked).toBeFalsy();

      clickDropdownToggle();
      expect(element).toHaveClass(dropdownConfig.openClass);
      expect($rootScope.clicked).toBeFalsy();

      checkboxEl.click();
      expect($rootScope.clicked).toBeTruthy();
    });

    // WAI-ARIA
    it('should aria markup to the `dropdown-toggle`', function() {
      var toggleEl = element.find('a');
      expect(toggleEl.attr('aria-haspopup')).toBe('true');
      expect(toggleEl.attr('aria-expanded')).toBe('false');

      clickDropdownToggle();
      expect(toggleEl.attr('aria-expanded')).toBe('true');
      clickDropdownToggle();
      expect(toggleEl.attr('aria-expanded')).toBe('false');
    });

    // pr/issue 3274
    it('should not raise $digest:inprog if dismissed during a digest cycle', function() {
      clickDropdownToggle();
      expect(element).toHaveClass(dropdownConfig.openClass);

      $rootScope.$apply(function() {
        $document.click();
      });

      expect(element).not.toHaveClass(dropdownConfig.openClass);
    });
  });

  describe('using dropdownMenuTemplate', function() {
    function dropdown() {
      $templateCache.put('custom.html', '<ul class="uib-dropdown-menu"><li>Item 1</li></ul>');

      return $compile('<li uib-dropdown><a href uib-dropdown-toggle></a><ul uib-dropdown-menu template-url="custom.html"></ul></li>')($rootScope);
    }

    beforeEach(function() {
      element = dropdown();
    });

    it('should apply custom template for dropdown menu', function() {
      element.find('a').click();
      expect(element.find('ul.uib-dropdown-menu').eq(0).find('li').eq(0).text()).toEqual('Item 1');
    });

    it('should clear ul when dropdown menu is closed', function() {
      element.find('a').click();
      expect(element.find('ul.uib-dropdown-menu').eq(0).find('li').eq(0).text()).toEqual('Item 1');
      element.find('a').click();
      expect(element.find('ul.uib-dropdown-menu').eq(0).find('li').length).toEqual(0);
    });
  });

  describe('using dropdown-append-to-body', function() {
    describe('with no value', function() {
      function dropdown() {
        return $compile('<li uib-dropdown dropdown-append-to-body><a href uib-dropdown-toggle></a><ul uib-dropdown-menu id="dropdown-menu"><li><a href>Hello On Body</a></li></ul></li>')($rootScope);
      }

      beforeEach(function() {
        element = dropdown();
        $document.find('body').append(element);
      });

      afterEach(function() {
        element.remove();
      });

      it('does not add the menu to the body', function() {
        expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
      });

      describe('when toggled open', function() {
        var toggle;
        beforeEach(function() {
          toggle = element.find('[uib-dropdown-toggle]');
          toggle.trigger('click');
        });
        it('adds the menu to the body', function() {
          expect($document.find('#dropdown-menu').parent()[0]).toBe($document.find('body')[0]);
        });

        describe('when toggled closed', function() {
          beforeEach(function() {
            toggle.trigger('click');
          });
          it('removes the menu from body', function() {
            expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
          });
        });

        describe('when closed by clicking on menu', function() {
          var menu;
          beforeEach(function() {
            menu = $document.find('#dropdown-menu a');
            menu.focus();
            menu.trigger('click');
          });
          it('focuses the dropdown element on close', function() {
            expect(document.activeElement).toBe(toggle[0]);
          });
          it('removes the menu from body', function() {
            expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
          });
        });
        describe('when the dropdown is removed', function() {
          beforeEach(function() {
            element.remove();
            $rootScope.$digest();
          });
          it('removes the menu from body', function() {
            expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
          });
        });
      });
    });

    describe('with a value', function() {
      function dropdown() {
        return $compile('<li uib-dropdown dropdown-append-to-body="appendToBody"><a href uib-dropdown-toggle></a><ul uib-dropdown-menu id="dropdown-menu"><li><a href>Hello On Body</a></li></ul></li>')($rootScope);
      }
      describe('that is not false', function() {
        beforeEach(function() {
          $rootScope.appendToBody = 'sure';

          element = dropdown();
          $document.find('body').append(element);
        });

        afterEach(function() {
          element.remove();
        });
        it('does not add the menu to the body', function() {
          expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
        });

        describe('when toggled open', function() {
          var toggle;
          beforeEach(function() {
            toggle = element.find('[uib-dropdown-toggle]');
            toggle.trigger('click');
          });
          it('adds the menu to the body', function() {
            expect($document.find('#dropdown-menu').parent()[0]).toBe($document.find('body')[0]);
          });

          describe('when toggled closed', function() {
            beforeEach(function() {
              toggle.trigger('click');
            });
            it('removes the menu from body', function() {
              expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
            });
          });

          describe('when closed by clicking on menu', function() {
            var menu;
            beforeEach(function() {
              menu = $document.find('#dropdown-menu a');
              menu.focus();
              menu.trigger('click');
            });
            it('focuses the dropdown element on close', function() {
              expect(document.activeElement).toBe(toggle[0]);
            });
            it('removes the menu from body', function() {
              expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
            });
          });
          describe('when the dropdown is removed', function() {
            beforeEach(function() {
              element.remove();
              $rootScope.$digest();
            });
            it('removes the menu from body', function() {
              expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
            });
          });
        });
      });

      describe('that is false', function() {
        beforeEach(function() {
          $rootScope.appendToBody = false;

          element = dropdown();
          $document.find('body').append(element);
        });

        afterEach(function() {
          element.remove();
        });

        it('does not add the menu to the body', function() {
          expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
        });

        describe('when toggled open', function() {
          var toggle;
          beforeEach(function() {
            toggle = element.find('[uib-dropdown-toggle]');
            toggle.trigger('click');
          });
          it('does not add the menu to the body', function() {
            expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
          });

          describe('when toggled closed', function() {
            beforeEach(function() {
              toggle.trigger('click');
            });
            it('does not remove the menu', function() {
              expect($document.find('#dropdown-menu').length).not.toEqual(0);
            });
          });

          describe('when closed by clicking on menu', function() {
            var menu;
            beforeEach(function() {
              menu = $document.find('#dropdown-menu a');
              menu.focus();
              menu.trigger('click');
            });
            it('focuses the dropdown element on close', function() {
              expect(document.activeElement).toBe(toggle[0]);
            });
            it('does not removes the menu from body', function() {
              expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
            });
          });
          describe('when the dropdown is removed', function() {
            beforeEach(function() {
              element.remove();
              $rootScope.$digest();
            });
            it('removes the menu from body', function() {
              expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
            });
          });
        });
      });
    });
  });

  describe('using dropdown-append-to', function() {
    var initialPage, container;

    function dropdown() {
      return $compile('<li uib-dropdown dropdown-append-to="appendTo"><a href uib-dropdown-toggle></a><ul class="dropdown-menu" uib-dropdown-menu id="dropdown-menu"><li><a href>Hello On Container</a></li></ul></li>')($rootScope);
    }

    beforeEach(function() {
      $document.find('body').append(angular.element('<div id="dropdown-container"></div>'));

      $rootScope.appendTo = container = $document.find('#dropdown-container');

      element = dropdown();
      $document.find('body').append(element);
    });

    afterEach(function() {
      // Cleanup the extra elements we appended
      $document.find('#dropdown-container').remove();
    });

    it('does not add the menu to the container', function() {
      expect($document.find('#dropdown-menu').parent()[0]).not.toBe(container[0]);
    });
    it('does not add open class on container', function() {
      expect(container).not.toHaveClass('uib-dropdown-open');
    });

    describe('when toggled open', function() {
      var toggle;
      beforeEach(function() {
        toggle = element.find('[uib-dropdown-toggle]');
        toggle.trigger('click');
      });
      it('adds the menu to the container', function() {
        expect($document.find('#dropdown-menu').parent()[0]).toBe(container[0]);
      });
      it('adds open class on container', function() {
        expect(container).toHaveClass('uib-dropdown-open');
      });

      describe('when toggled closed', function() {
        beforeEach(function() {
          toggle.trigger('click');
        });
        it('removes the menu from the container', function() {
          expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
        });
        it('removes open class from container', function() {
          expect(container).not.toHaveClass('uib-dropdown-open');
        });
      });

      describe('when closed by clicking on menu', function() {
        var menu;
        beforeEach(function() {
          menu = $document.find('#dropdown-menu a');
          menu.focus();
          menu.trigger('click');
        });
        it('focuses the dropdown element on close', function() {
          expect(document.activeElement).toBe(toggle[0]);
        });
        it('removes the menu from the container', function() {
          expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
        });
        it('removes open class from container', function() {
          expect(container).not.toHaveClass('uib-dropdown-open');
        });
      });
      describe('when the dropdown is removed', function() {
        beforeEach(function() {
          element.remove();
          $rootScope.$digest();
        });
        it('removes the menu from the container', function() {
          expect($document.find('#dropdown-menu').parent()[0]).not.toBe($document.find('body')[0]);
        });
      });
    });
  });

  describe('using dropdown-append-to with two dropdowns', function() {
    function dropdown() {
      return $compile('<div><div class="dropdown1" uib-dropdown dropdown-append-to="appendTo" on-toggle="log(1, open)"><a href uib-dropdown-toggle></a><ul class="dropdown-menu" uib-dropdown-menu id="dropdown-menu"><li><a href>Hello On Container</a></li></ul></div><div class="dropdown2" uib-dropdown dropdown-append-to="appendTo" on-toggle="log(2, open)"><a href uib-dropdown-toggle></a><ul class="dropdown-menu" uib-dropdown-menu id="dropdown-menu"><li><a href>Hello On Container</a></li></ul></div></div>')($rootScope);
    }

    beforeEach(function() {
      $document.find('body').append(angular.element('<div id="dropdown-container"></div>'));

      $rootScope.appendTo = $document.find('#dropdown-container');
      $rootScope.log = jasmine.createSpy('log');

      element = dropdown();
      $document.find('body').append(element);
    });

    afterEach(function() {
      // Cleanup the extra elements we appended
      $document.find('#dropdown-container').remove();
    });

    it('should keep the class when toggling from one dropdown to another with the same container', function() {
      var container = $document.find('#dropdown-container');

      expect(container).not.toHaveClass('uib-dropdown-open');
      element.find('.dropdown1 [uib-dropdown-toggle]').click();
      expect(container).toHaveClass('uib-dropdown-open');
      element.find('.dropdown2 [uib-dropdown-toggle]').click();
      expect(container).toHaveClass('uib-dropdown-open');
    });
  });

  describe('using dropdown-append-to with two dropdowns in different containers', function() {
    it('should set the open class of each container', function() {
      element = angular.element('<div><div id="container1"></div><div id="container2"></div>' +
        '<div uib-dropdown dropdown-append-to="container1"><a href uib-dropdown-toggle></a><ul uib-dropdown-menu></ul></div>' +
        '<div uib-dropdown dropdown-append-to="container2"><a href uib-dropdown-toggle></a><ul uib-dropdown-menu></ul></div></div>');
      $document.find('body').append(element);
      var container1 = $rootScope.container1 = element.find('#container1');
      var container2 = $rootScope.container2 = element.find('#container2');
      $compile(element)($rootScope);
      var toggles = element.find('[uib-dropdown-toggle]');

      toggles.eq(0).click();
      expect(container1).toHaveClass('uib-dropdown-open');
      toggles.eq(1).click();
      expect(container1).not.toHaveClass('uib-dropdown-open');
      expect(container2).toHaveClass('uib-dropdown-open');
      toggles.eq(1).click();
      expect(container2).not.toHaveClass('uib-dropdown-open');
    });
  });

  describe('when the scope of an open dropdown is destroyed', function() {
    var dropdownScope;

    function open(attributes) {
      dropdownScope = $rootScope.$new();
      element = $compile('<div uib-dropdown ' + attributes + '><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></div>')(dropdownScope);
      $document.find('body').append(element);
      clickDropdownToggle();
    }

    it('should remove the listeners of the document', function() {
      spyOn($document, 'on').and.callThrough();
      spyOn($document, 'off').and.callThrough();
      open('');
      dropdownScope.$destroy();

      expect($document.on.calls.allArgs().length).toBe(2);
      expect($document.off.calls.allArgs()).toEqual($document.on.calls.allArgs());
    });

    it('should remove the open class of the body', function() {
      open('dropdown-append-to-body');
      expect($document.find('body')).toHaveClass('uib-dropdown-open');
      dropdownScope.$destroy();
      expect($document.find('body')).not.toHaveClass('uib-dropdown-open');
      element.remove();

      open('dropdown-append-to-body');
      clickDropdownToggle();
      expect($document.find('body')).not.toHaveClass('uib-dropdown-open');
    });
  });

  describe('using a template that is loaded later', function() {
    var $httpBackend;

    beforeEach(inject(function(_$httpBackend_) {
      $httpBackend = _$httpBackend_;
      $httpBackend.whenGET('slow.html').respond('<ul class="dropdown-menu"><li>Item 1</li></ul>');
      element = $compile('<div uib-dropdown><button uib-dropdown-toggle></button><ul uib-dropdown-menu template-url="slow.html"></ul></div>')($rootScope);
      $rootScope.$digest();
    }));

    it('should not show it if the dropdown is closed', function() {
      element.find('button').click();
      element.find('button').click();
      $httpBackend.flush();
      expect(element.find('li').length).toBe(0);
    });

    it('should compile it once if the dropdown is closed and opened again', function() {
      element.find('button').click();
      element.find('button').click();
      element.find('button').click();
      var dropdownScope = $rootScope.$$childTail;
      $httpBackend.flush();
      expect(element.find('li').length).toBe(1);
      expect(dropdownScope.$$childHead).not.toBe(null);
      expect(dropdownScope.$$childHead).toBe(dropdownScope.$$childTail);

      element.find('button').click();
      expect(dropdownScope.$$childHead).toBe(null);
    });
  });

  describe('using dropdown-append-to-body with a template', function() {
    it('should show the menu below the toggle', function() {
      $templateCache.put('custom.html', '<ul class="dropdown-menu" id="dropdown-menu" style="position: absolute; margin: 0"><li>Item 1</li></ul>');
      element = $compile('<div uib-dropdown dropdown-append-to-body style="margin: 50px"><button uib-dropdown-toggle></button><ul uib-dropdown-menu template-url="custom.html"></ul></div>')($rootScope);
      $document.find('body').append(element);
      element.find('button').click();

      var menu = $document.find('#dropdown-menu');
      expect(menu.parent()[0]).toBe(document.body);
      expect(menu[0].style.display).toBe('block');
      expect(menu.offset().left).toBeCloseTo(element.offset().left, 0);
      expect(menu.offset().top).toBeCloseTo(element.offset().top + element.outerHeight(), 0);

      element.find('button').click();
      expect($document.find('#dropdown-menu').length).toBe(0);
    });

    it('should align the menu with the right of the dropdown with dropdown-menu-right, each time', function() {
      $templateCache.put('custom.html', '<ul class="dropdown-menu dropdown-menu-right" id="dropdown-menu" style="position: absolute; margin: 0"><li>Item 1</li></ul>');
      element = $compile('<div uib-dropdown dropdown-append-to-body style="margin-left: 100px; width: 200px"><button uib-dropdown-toggle></button><ul uib-dropdown-menu template-url="custom.html"></ul></div>')($rootScope);
      $document.find('body').append(element);

      for (var i = 0; i < 2; i++) {
        element.find('button').click();
        var menu = $document.find('#dropdown-menu')[0].getBoundingClientRect();
        expect(menu.width).toBeLessThan(200);
        expect(menu.right).toBeCloseTo(element[0].getBoundingClientRect().right, -0.5);
        element.find('button').click();
      }
    });

    // Without jQuery, see also test/e2e/overlays.spec.js
    it('should accept a template that starts with a comment', function() {
      $templateCache.put('custom.html', '<!-- Menu --><ul class="dropdown-menu" id="dropdown-menu" style="position: absolute; margin: 0"><li><a href>Item 1</a></li></ul>');
      element = $compile('<div uib-dropdown dropdown-append-to-body auto-close="outsideClick" style="margin: 50px"><button uib-dropdown-toggle></button><ul uib-dropdown-menu template-url="custom.html"></ul></div>')($rootScope);
      $document.find('body').append(element);
      element.find('button').click();

      var menu = $document.find('#dropdown-menu');
      expect(menu.offset().left).toBeCloseTo(element.offset().left, 0);
      menu.find('a').click();
      expect($document.find('#dropdown-menu').length).toBe(1);
      element.find('button').click();
      expect($document.find('body').contents().filter(function() { return this.data === ' Menu '; }).length).toBe(0);
      element.find('button').click();
      element.find('button').click();
      expect(element.find('.dropdown-menu').length).toBe(1);
    });
  });

  describe('using a menu with ng-if', function() {
    it('should use the current menu', function() {
      $rootScope.hasMenu = true;
      element = $compile('<div uib-dropdown keyboard-nav auto-close="outsideClick"><button uib-dropdown-toggle></button><ul uib-dropdown-menu ng-if="hasMenu"><li><a href>Hello</a></li></ul></div>')($rootScope);
      $document.find('body').append(element);
      $rootScope.$digest();
      $rootScope.$apply('hasMenu = false');
      $rootScope.$apply('hasMenu = true');

      element.find('button').click();
      triggerKeyDown(element.find('button'), 40);
      expect(element.find('ul a')).toHaveFocus();
      element.find('ul a').click();
      expect(element).toHaveClass(dropdownConfig.openClass);
    });

    it('should use the current menu when an animation removes the previous one', function() {
      var previous;
      spyOn($animate, 'leave').and.callFake(function(elem) {
        previous = elem;
        return {done: angular.noop};
      });
      $rootScope.hasMenu = true;
      element = $compile('<div uib-dropdown dropdown-append-to-body><button uib-dropdown-toggle></button><ul uib-dropdown-menu ng-if="hasMenu"><li>Hello</li></ul></div>')($rootScope);
      $document.find('body').append(element);
      $rootScope.$digest();
      $rootScope.$apply('hasMenu = false');
      $rootScope.$apply('hasMenu = true');
      var menu = element.find('ul').not(previous);
      expect(menu.length).toBe(1);

      element.find('button').click();
      expect(menu.parent()[0]).toBe(document.body);
      element.find('button').click();
      expect(menu.parent()[0]).toBe(element[0]);

      previous.remove();
      element.find('button').click();
      expect(menu.parent()[0]).toBe(document.body);
    });

    it('should use the current one of two menus', function() {
      element = $compile('<div uib-dropdown dropdown-append-to-body><button uib-dropdown-toggle></button><ul uib-dropdown-menu ng-if="!second">1</ul><ul uib-dropdown-menu ng-if="second">2</ul></div>')($rootScope);
      $document.find('body').append(element);
      $rootScope.$digest();
      [false, true, false].forEach(function(second) {
        $rootScope.$apply(function() { $rootScope.second = second; });
        var menu = element.find('ul');
        expect(menu.text()).toBe(second ? '2' : '1');
        element.find('button').click();
        expect(menu.parent()[0]).toBe(document.body);
        element.find('button').click();
      });
    });

    it('should show one menu when it has a template', function() {
      $templateCache.put('custom.html', '<ul class="dropdown-menu custom"><li>Item 1</li></ul>');
      $rootScope.hasMenu = true;
      element = $compile('<div uib-dropdown><button uib-dropdown-toggle></button><ul uib-dropdown-menu template-url="custom.html" ng-if="hasMenu"></ul></div>')($rootScope);
      $document.find('body').append(element);
      $rootScope.$digest();
      element.find('button').click();
      $rootScope.$apply('hasMenu = false');
      $rootScope.$apply('hasMenu = true');

      element.find('button').click();
      expect(element.find('.custom').length).toBe(0);
      element.find('button').click();
      expect(element.find('.custom').length).toBe(1);
    });
  });

  describe('using is-open', function() {
    describe('with uib-dropdown-toggle', function() {
      beforeEach(function() {
        $rootScope.isopen = true;
        element = $compile('<li uib-dropdown is-open="isopen"><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
        $rootScope.$digest();
      });

      it('should be open initially', function() {
        expect(element).toHaveClass(dropdownConfig.openClass);
      });

      it('should change `is-open` binding when toggles', function() {
        clickDropdownToggle();
        expect($rootScope.isopen).toBe(false);
      });

      it('should toggle when `is-open` changes', function() {
        $rootScope.isopen = false;
        $rootScope.$digest();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });

      it('focus toggle element when opening', function() {
        $document.find('body').append(element);
        clickDropdownToggle();
        $rootScope.isopen = false;
        $rootScope.$digest();
        expect(element.find('a')).not.toHaveFocus();
        $rootScope.isopen = true;
        $rootScope.$digest();
        expect(element.find('a')).toHaveFocus();
      });
    });

    describe('without uib-dropdown-toggle', function() {
      beforeEach(function() {
        $rootScope.isopen = true;
        element = $compile('<li uib-dropdown is-open="isopen"><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
        $rootScope.$digest();
      });

      it('should be open initially', function() {
        expect(element).toHaveClass(dropdownConfig.openClass);
      });

      it('should toggle when `is-open` changes', function() {
        $rootScope.isopen = false;
        $rootScope.$digest();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });
    });
  });

  describe('using on-toggle', function() {
    describe('with is-open to false', function() {
      beforeEach(function() {
        $rootScope.toggleHandler = jasmine.createSpy('toggleHandler');
        $rootScope.isopen = false;
        element = $compile('<li uib-dropdown on-toggle="toggleHandler(open)" is-open="isopen"><a uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
        $rootScope.$digest();
      });

      it('should not have been called initially', function() {
        expect($rootScope.toggleHandler).not.toHaveBeenCalled();
      });

      it('should call it correctly when toggles', function() {
        $rootScope.isopen = true;
        $rootScope.$digest();

        $animate.flush();
        $rootScope.$digest();
        expect($rootScope.toggleHandler).toHaveBeenCalledWith(true);

        clickDropdownToggle();
        $animate.flush();
        $rootScope.$digest();
        expect($rootScope.toggleHandler).toHaveBeenCalledWith(false);
      });
    });

    describe('with is-open to true', function() {
      beforeEach(function() {
        $rootScope.toggleHandler = jasmine.createSpy('toggleHandler');
        $rootScope.isopen = true;
        element = $compile('<li uib-dropdown on-toggle="toggleHandler(open)" is-open="isopen"><a uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
        $rootScope.$digest();
      });

      it('should not have been called initially', function() {
        expect($rootScope.toggleHandler).not.toHaveBeenCalled();
      });

      it('should call it correctly when toggles', function() {
        $rootScope.isopen = false;
        $rootScope.$digest();

        $animate.flush();
        $rootScope.$digest();
        expect($rootScope.toggleHandler).toHaveBeenCalledWith(false);

        $rootScope.isopen = true;
        $rootScope.$digest();

        $animate.flush();
        $rootScope.$digest();
        expect($rootScope.toggleHandler).toHaveBeenCalledWith(true);
      });
    });

    describe('with dropdown-append-to-body and another dropdown that is open', function() {
      it('should call it for both', function() {
        $rootScope.toggleHandler = jasmine.createSpy('toggleHandler');
        var dropdown = function(name) {
          return '<li uib-dropdown dropdown-append-to-body on-toggle="toggleHandler(\'' + name + '\', open)"><a uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></li>';
        };
        element = $compile('<ul>' + dropdown('first') + dropdown('second') + '</ul>')($rootScope);
        $rootScope.$digest();
        element.find('a').eq(0).click();
        $animate.flush();
        $rootScope.$digest();
        $rootScope.toggleHandler.calls.reset();

        element.find('a').eq(1).click();
        $animate.flush();
        $rootScope.$digest();
        expect($rootScope.toggleHandler).toHaveBeenCalledWith('second', true);
        expect($rootScope.toggleHandler).toHaveBeenCalledWith('first', false);
        expect($rootScope.toggleHandler.calls.count()).toBe(2);
        expect($document.find('body')).toHaveClass('uib-dropdown-open');
        element.find('a').eq(1).click();
        expect($document.find('body')).not.toHaveClass('uib-dropdown-open');
      });
    });

    describe('without is-open', function() {
      beforeEach(function() {
        $rootScope.toggleHandler = jasmine.createSpy('toggleHandler');
        element = $compile('<li uib-dropdown on-toggle="toggleHandler(open)"><a uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
        $rootScope.$digest();
      });

      it('should not have been called initially', function() {
        expect($rootScope.toggleHandler).not.toHaveBeenCalled();
      });

      it('should call it when clicked', function() {
        clickDropdownToggle();

        $animate.flush();
        $rootScope.$digest();
        expect($rootScope.toggleHandler).toHaveBeenCalledWith(true);

        clickDropdownToggle();

        $animate.flush();
        $rootScope.$digest();
        expect($rootScope.toggleHandler).toHaveBeenCalledWith(false);
      });
    });
  });

  describe('using auto-close', function() {
    function dropdown(autoClose) {
      return $compile('<li uib-dropdown ' +
        (autoClose === undefined ? '' : 'auto-close="' + autoClose + '"') +
        '><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li><a href>Hello</a></li></ul></li>')($rootScope);
    }

    describe('always', function() {
      it('should close on document click if no auto-close is specified', function() {
        element = dropdown();
        clickDropdownToggle();
        expect(element).toHaveClass(dropdownConfig.openClass);
        $document.click();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });

      it('should close on document click if empty auto-close is specified', function() {
        element = dropdown('');
        clickDropdownToggle();
        expect(element).toHaveClass(dropdownConfig.openClass);
        $document.click();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });
    });

    describe('disabled', function() {
      it('auto-close="disabled"', function() {
        element = dropdown('disabled');
        clickDropdownToggle();
        expect(element).toHaveClass(dropdownConfig.openClass);
        $document.click();
        expect(element).toHaveClass(dropdownConfig.openClass);
      });

      it('control with is-open', function() {
        $rootScope.isopen = true;
        element = $compile('<li uib-dropdown is-open="isopen" auto-close="disabled"><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li>Hello</li></ul></li>')($rootScope);
        $rootScope.$digest();

        expect(element).toHaveClass(dropdownConfig.openClass);
        //should remain open
        $document.click();
        expect(element).toHaveClass(dropdownConfig.openClass);
        //now should close
        $rootScope.isopen = false;
        $rootScope.$digest();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });

      it('should close anyway if toggle is clicked', function() {
        element = dropdown('disabled');
        clickDropdownToggle();
        expect(element).toHaveClass(dropdownConfig.openClass);
        clickDropdownToggle();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });

      it('should close anyway if esc is pressed', function() {
        element = dropdown('disabled');
        var dropdownMenu = element.find('[uib-dropdown-menu]');
        $document.find('body').append(element);
        clickDropdownToggle();
        triggerKeyDown(dropdownMenu, 27);
        expect(element).not.toHaveClass(dropdownConfig.openClass);
        expect(element.find('a')).toHaveFocus();
      });

      it('should close anyway if another dropdown is opened', function() {
        var elm1 = dropdown('disabled');
        var elm2 = dropdown();
        expect(elm1).not.toHaveClass(dropdownConfig.openClass);
        expect(elm2).not.toHaveClass(dropdownConfig.openClass);
        clickDropdownToggle(elm1);
        expect(elm1).toHaveClass(dropdownConfig.openClass);
        expect(elm2).not.toHaveClass(dropdownConfig.openClass);
        clickDropdownToggle(elm2);
        expect(elm1).not.toHaveClass(dropdownConfig.openClass);
        expect(elm2).toHaveClass(dropdownConfig.openClass);
      });
    });

    describe('outsideClick', function() {
      it('should close only on a click outside of the dropdown menu', function() {
        element = dropdown('outsideClick');
        clickDropdownToggle();
        expect(element).toHaveClass(dropdownConfig.openClass);
        element.find('ul li a').click();
        expect(element).toHaveClass(dropdownConfig.openClass);
        $document.click();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });

      it('should stay open when a click on the toggle or in the menu removes its target', function() {
        $rootScope.first = true;
        element = $compile('<li uib-dropdown auto-close="outsideClick"><button uib-dropdown-toggle><i ng-if="first">1</i></button>' +
          '<ul uib-dropdown-menu><li ng-if="!first" ng-click="$root.first = true">Hello</li></ul></li>')($rootScope);
        $document.find('body').append(element);
        $rootScope.$digest();
        element.find('button').on('click', function() {
          $rootScope.$apply('first = false');
        });

        element.find('i')[0].click();
        expect(element.find('i').length).toBe(0);
        expect(element).toHaveClass(dropdownConfig.openClass);

        element.find('li')[0].click();
        expect(element.find('li').length).toBe(0);
        expect(element).toHaveClass(dropdownConfig.openClass);

        $document.find('body')[0].click();
        expect(element).not.toHaveClass(dropdownConfig.openClass);
      });

      it('should work with dropdown-append-to-body', function() {
        element = $compile('<li uib-dropdown dropdown-append-to-body auto-close="outsideClick"><a href uib-dropdown-toggle></a><ul uib-dropdown-menu id="dropdown-menu"><li><a href>Hello On Body</a></li></ul></li>')($rootScope);
        clickDropdownToggle();
        var dropdownMenu = $document.find('#dropdown-menu');
        expect(dropdownMenu.parent()).toHaveClass(dropdownConfig.appendToOpenClass);
        dropdownMenu.find('li').eq(0).trigger('click');
        expect(dropdownMenu.parent()).toHaveClass(dropdownConfig.appendToOpenClass);
        $document.click();
        expect(dropdownMenu.parent()).not.toHaveClass(dropdownConfig.appendToOpenClass);
      });
    });
  });

  describe('using keyboard-nav', function() {
    function dropdown() {
      return $compile('<li uib-dropdown keyboard-nav><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li><a href>Hello</a></li><li><a href>Hello Again</a></li></ul></li>')($rootScope);
    }
    function getFocusedElement() {
      return angular.element(document.activeElement);
    }
    beforeEach(function() {
      element = dropdown();
    });

    it('should focus first list element when down arrow pressed', function() {
      $document.find('body').append(element);
      clickDropdownToggle();
      triggerKeyDown(getFocusedElement(), 40);

      expect(element).toHaveClass(dropdownConfig.openClass);
      var optionEl = element.find('ul').eq(0).find('a').eq(0);
      expect(optionEl).toHaveFocus();
    });

    it('should not focus first list element when down arrow pressed if closed', function() {
      $document.find('body').append(element);
      triggerKeyDown(getFocusedElement(), 40);

      expect(element).not.toHaveClass(dropdownConfig.openClass);
      var focusEl = element.find('ul').eq(0).find('a').eq(0);
      expect(focusEl).not.toHaveFocus();
    });

    it('should focus second list element when down arrow pressed twice', function() {
      $document.find('body').append(element);
      clickDropdownToggle();
      triggerKeyDown(getFocusedElement(), 40);
      triggerKeyDown(getFocusedElement(), 40);

      expect(element).toHaveClass(dropdownConfig.openClass);
      var focusEl = element.find('ul').eq(0).find('a').eq(1);
      expect(focusEl).toHaveFocus();
    });

    it('should not focus first list element when up arrow pressed after dropdown toggled', function() {
      $document.find('body').append(element);
      clickDropdownToggle();
      expect(element).toHaveClass(dropdownConfig.openClass);

      triggerKeyDown(getFocusedElement(), 38);
      var focusEl = element.find('ul').eq(0).find('a').eq(0);
      expect(focusEl).not.toHaveFocus();
    });

    it('should focus last list element when up arrow pressed after dropdown toggled', function() {
      $document.find('body').append(element);
      clickDropdownToggle();
      triggerKeyDown(getFocusedElement(), 38);

      expect(element).toHaveClass(dropdownConfig.openClass);
      var focusEl = element.find('ul').eq(0).find('a').eq(1);
      expect(focusEl).toHaveFocus();
    });

    it('should not change focus when other keys are pressed', function() {
      $document.find('body').append(element);
      clickDropdownToggle();
      triggerKeyDown(getFocusedElement(), 37);

      expect(element).toHaveClass(dropdownConfig.openClass);
      var focusEl = element.find('ul').eq(0).find('a');
      expect(focusEl[0]).not.toHaveFocus();
      expect(focusEl[1]).not.toHaveFocus();
    });

    it('should focus first list element when down arrow pressed 2x and up pressed 1x', function() {
      $document.find('body').append(element);
      clickDropdownToggle();
      triggerKeyDown(getFocusedElement(), 40);
      triggerKeyDown(getFocusedElement(), 40);

      triggerKeyDown(getFocusedElement(), 38);

      expect(element).toHaveClass(dropdownConfig.openClass);
      var focusEl = element.find('ul').eq(0).find('a').eq(0);
      expect(focusEl).toHaveFocus();
    });

    it('should stay focused on final list element if down pressed at list end', function() {
      $document.find('body').append(element);
      clickDropdownToggle();
      triggerKeyDown(getFocusedElement(), 40);
      triggerKeyDown(getFocusedElement(), 40);

      expect(element).toHaveClass(dropdownConfig.openClass);
      var focusEl = element.find('ul').eq(0).find('a').eq(1);
      expect(focusEl).toHaveFocus();

      triggerKeyDown(element, 40);
      expect(focusEl).toHaveFocus();
    });

    it('should not throw when there are fewer elements than before, or none', function() {
      $rootScope.items = [1, 2, 3];
      element = $compile('<li uib-dropdown keyboard-nav><a href uib-dropdown-toggle></a><ul uib-dropdown-menu><li ng-repeat="item in items"><a href>{{item}}</a></li></ul></li>')($rootScope);
      $document.find('body').append(element);
      clickDropdownToggle();
      triggerKeyDown(getFocusedElement(), 38);
      expect(element.find('ul a').eq(2)).toHaveFocus();

      $rootScope.$apply('items = [1, 2]');
      element.find('ul a')[0].focus();
      triggerKeyDown(getFocusedElement(), 40);
      expect(element.find('ul a').eq(1)).toHaveFocus();

      $rootScope.$apply('items = []');
      element.find('[uib-dropdown-toggle]').focus();
      triggerKeyDown(getFocusedElement(), 40);
      triggerKeyDown(getFocusedElement(), 38);
      expect(element.find('[uib-dropdown-toggle]')).toHaveFocus();
    });

    it('should move one element at a time after another dropdown was open', function() {
      element = angular.element('<div>').append(dropdown(), dropdown());
      $document.find('body').append(element);
      element.find('[uib-dropdown-toggle]').eq(0).click();
      element.find('[uib-dropdown-toggle]').eq(1).click();
      triggerKeyDown(getFocusedElement(), 40);
      expect(element.find('ul').eq(1).find('a').eq(0)).toHaveFocus();
    });

    it('should close if esc is pressed while focused', function() {
      element = dropdown('disabled');
      $document.find('body').append(element);
      clickDropdownToggle();

      triggerKeyDown(getFocusedElement(), 40);

      expect(element).toHaveClass(dropdownConfig.openClass);
      var focusEl = element.find('ul').eq(0).find('a').eq(0);
      expect(focusEl).toHaveFocus();

      triggerKeyDown(getFocusedElement(), 27);
      expect(element).not.toHaveClass(dropdownConfig.openClass);
    });

    describe('with dropdown-append-to-body', function() {
      function dropdown() {
        return $compile('<li uib-dropdown dropdown-append-to-body keyboard-nav><a href uib-dropdown-toggle>foo</a><ul uib-dropdown-menu id="dropdown-menu"><li><a href>Hello On Body</a></li><li><a href>Hello Again</a></li></ul></li>')($rootScope);
      }

      beforeEach(function() {
        element = dropdown();
      });

      it('should focus first list element when down arrow pressed', function() {
        $document.find('body').append(element);
        clickDropdownToggle();

        var dropdownMenu = $document.find('#dropdown-menu');

        triggerKeyDown(getFocusedElement(), 40);

        expect(dropdownMenu.parent()).toHaveClass(dropdownConfig.appendToOpenClass);
        var focusEl = $document.find('ul').eq(0).find('a');
        expect(focusEl).toHaveFocus();
      });

      it('should focus second list element when down arrow pressed twice', function() {
        $document.find('body').append(element);
        clickDropdownToggle();
        var dropdownMenu = $document.find('#dropdown-menu');
        triggerKeyDown(getFocusedElement(), 40);
        triggerKeyDown(getFocusedElement(), 40);
        triggerKeyDown(getFocusedElement(), 40);

        expect(dropdownMenu.parent()).toHaveClass(dropdownConfig.appendToOpenClass);
        var elem1 = $document.find('ul');
        var elem2 = elem1.find('a');
        var focusEl = $document.find('ul').eq(0).find('a').eq(1);
        expect(focusEl).toHaveFocus();
      });
    });
  });

  it('should append to the body of the page, not to the one of a foreignObject', function() {
    var foreignObject = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
    foreignObject.appendChild(document.createElementNS('http://www.w3.org/1999/xhtml', 'body'));
    element = angular.element('<div><div uib-dropdown dropdown-append-to-body><a href uib-dropdown-toggle></a><ul uib-dropdown-menu id="dropdown-menu"><li>Hello</li></ul></div></div>').append(foreignObject);
    $document.find('body').append(element);
    $compile(element)($rootScope);
    clickDropdownToggle();

    expect($document.find('[id=dropdown-menu]').length).toBe(1);
    expect($document.find('#dropdown-menu').parent()[0]).toBe(document.body);
    clickDropdownToggle();
  });

  describe('using dropdown-append-to', function() {
    function open(menuClass, position, parent) {
      element = angular.element('<div style="position: ' + (position || 'relative') + '; width: 300px; height: 200px; margin: 50px; border: 5px solid; overflow: auto"><div style="height: 900px; padding-top: 80px">' +
        '<div style="display: inline-block; margin-left: 100px" uib-dropdown dropdown-append-to="container"><button uib-dropdown-toggle>Toggle menu</button>' +
        '<ul uib-dropdown-menu style="position: absolute; margin: 0" class="' + menuClass + '"><li>Hello</li></ul></div></div></div>');
      (parent || $document.find('body')).append(element);
      $rootScope.container = element;
      $compile(element)($rootScope);
      element[0].scrollTop = 60;
      element.find('button').click();

      return {
        menu: element.children('ul')[0].getBoundingClientRect(),
        host: element.find('[uib-dropdown]')[0].getBoundingClientRect()
      };
    }

    it('should align the menu with the left of the dropdown', function() {
      var rects = open('');
      expect(rects.menu.top).toBeCloseTo(rects.host.bottom, -0.5);
      expect(rects.menu.left).toBeCloseTo(rects.host.left, -0.5);
    });

    it('should align the menu with the right of the dropdown with dropdown-menu-right', function() {
      var rects = open('dropdown-menu-right');
      expect(rects.menu.top).toBeCloseTo(rects.host.bottom, -0.5);
      expect(rects.menu.right).toBeCloseTo(rects.host.right, -0.5);
    });

    it('should align the menu when the container is not positioned', function() {
      ['', 'dropdown-menu-right'].forEach(function(menuClass) {
        var rects = open(menuClass, 'static');
        expect(rects.menu.top).toBeCloseTo(rects.host.bottom, -0.5);
        var side = menuClass ? 'right' : 'left';
        expect(rects.menu[side]).toBeCloseTo(rects.host[side], -0.5);
        element.remove();
      });
    });

    // Other styles than the position have the same effect
    ['transform: translateZ(0)', 'will-change: transform', 'filter: blur(0)'].forEach(function(style) {
      it('should align the menu in a container, or in its parent, with ' + style, function() {
        [style, ''].forEach(function(containerStyle) {
          ['', 'dropdown-menu-right'].forEach(function(menuClass) {
            var parent = angular.element('<div style="margin: 30px; width: 600px"></div>').appendTo('body');
            if (!containerStyle) {
              parent[0].style.cssText += style;
            }
            var rects = open(menuClass, 'static; ' + containerStyle, parent);
            var side = menuClass ? 'right' : 'left';
            expect(rects.menu.top).toBeCloseTo(rects.host.bottom, -0.5);
            expect(rects.menu[side]).toBeCloseTo(rects.host[side], -0.5);
            parent.remove();
          });
        });
      });
    });
  });

  // issue #5942
  describe('using dropdown-append-to-body with dropdown-menu-right class', function() {
    function dropdown() {
      return $compile('<li style="float: right;" uib-dropdown dropdown-append-to-body><a href uib-dropdown-toggle>Toggle menu</a><ul uib-dropdown-menu class="dropdown-menu-right" id="dropdown-menu"><li><a href>Hello On Body</a></li></ul></li>')($rootScope);
    }

    beforeEach(function() {
      element = dropdown();
      $document.find('body').append(element);

      var menu = $document.find('#dropdown-menu');
      menu.css('position', 'absolute');
    });

    afterEach(function() {
      element.remove();
    });

    it('should align the menu correctly when the body has no vertical scrollbar', function() {
      var toggle = element.find('[uib-dropdown-toggle]');
      var menu = $document.find('#dropdown-menu');
      toggle.trigger('click');

      // Get the offsets of the rightmost position of both the toggle and the menu (offset from the left of the window)
      var toggleRight = Math.round(toggle.offset().left + toggle.outerWidth());
      var menuRight = Math.round(menu.offset().left + menu.outerWidth());
      expect(menuRight).toBe(toggleRight);
    });

    it('should align the menu correctly when the page is higher than the window but its scrollbar is hidden', inject(function($uibPosition) {
      spyOn($uibPosition, 'scrollbarWidth').and.returnValue(17);
      var body = $document.find('body').css('overflow', 'hidden');
      element.css('margin-bottom', '5000px');
      element.find('[uib-dropdown-toggle]').trigger('click');

      expect($document.find('#dropdown-menu')[0].getBoundingClientRect().right).toBeCloseTo(element[0].getBoundingClientRect().right, -0.5);
      body.css('overflow', '');
    }));

    it('should align the menu when the body is positioned, and scrolls', function() {
      var html = $document.find('html').css('overflow', 'hidden');
      // The border takes the place of a scrollbar, which a headless browser can hide
      var body = $document.find('body').css({position: 'relative', overflow: 'auto', width: '500px', height: '300px', margin: '20px', borderRight: '15px solid'});
      element.css({marginTop: '80px', marginBottom: '5000px'});
      body.scrollTop(40);
      var scrollTop = body.scrollTop();
      element.find('[uib-dropdown-toggle]').trigger('click');

      var menu = $document.find('#dropdown-menu').css('margin', 0)[0].getBoundingClientRect();
      var host = element[0].getBoundingClientRect();
      html.css('overflow', '');
      body.css({position: '', overflow: '', width: '', height: '', margin: '', borderRight: ''});

      expect(scrollTop).toBeGreaterThan(0);
      expect(menu.right).toBeCloseTo(host.right, -0.5);
      expect(menu.top).toBeCloseTo(host.bottom, -0.5);
    });
  });
});
