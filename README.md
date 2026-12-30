# UI Bootstrap, not dead

[AngularJS](https://angularjs.notdead.dev/) components for [Bootstrap](https://getbootstrap.com/docs/3.4/) 3: accordion, alert, buttons, carousel, collapse, date picker, dropdown, modal, pagination, popover, progress bar, rating, tabs, time picker, tooltip and typeahead. They need neither jQuery nor the JavaScript of Bootstrap.

This is an independent, community-maintained continuation of [angular-ui/bootstrap](https://github.com/angular-ui/bootstrap), which its authors archived after version 2.5.6. It replaces `angular-ui-bootstrap` without changes in most applications: see the [changelog](CHANGELOG.md).

## Install

In an existing application, keep the name of the original package:

```shell
npm install angular-ui-bootstrap@npm:@notdeaddev/angular-ui-bootstrap
```

In a new one, you can also use `npm install @notdeaddev/angular-ui-bootstrap`. Then add the module to your application:

```js
import 'angular-ui-bootstrap';

angular.module('myApp', ['ui.bootstrap']);
```

You also need the CSS of Bootstrap 3, for example from the npm package `bootstrap@3`. Two modules of AngularJS are optional: `ngAnimate` for the animations, and `ngTouch` to swipe the carousel.

### Only some components

```js
import accordion from 'angular-ui-bootstrap/src/accordion';
import datepicker from 'angular-ui-bootstrap/src/datepicker';

angular.module('myApp', [accordion, datepicker]);
```

This also loads their templates and their CSS, so your bundler has to support CSS files. If it does not, import `angular-ui-bootstrap/src/datepicker/index-nocss.js`, for example, and load `dist/ui-bootstrap-csp.css` in your page.

### With a script tag

```html
<script src="https://cdn.jsdelivr.net/npm/@notdeaddev/angular-ui-bootstrap@2.6.0/dist/ui-bootstrap-tpls.min.js"></script>
```

| File in `dist`         | Content                                                                         |
| ---------------------- | ------------------------------------------------------------------------------- |
| `ui-bootstrap-tpls.js` | All the components and their templates                                          |
| `ui-bootstrap.js`      | All the components, for applications that have their own templates              |
| `ui-bootstrap-csp.css` | The styles, for pages with a Content Security Policy that forbids inline styles |

The two scripts also exist as `.min.js`.

## Documentation

The settings of each component are in the `docs` folder next to its source, with an example:
[accordion](src/accordion/docs/readme.md),
[alert](src/alert/docs/readme.md),
[buttons](src/buttons/docs/readme.md),
[carousel](src/carousel/docs/readme.md),
[collapse](src/collapse/docs/readme.md),
[date parser](src/dateparser/docs/readme.md),
[date picker](src/datepicker/docs/readme.md),
[date picker popup](src/datepickerPopup/docs/readme.md),
[dropdown](src/dropdown/docs/readme.md),
[modal](src/modal/docs/readme.md),
[pager](src/pager/docs/readme.md),
[pagination](src/pagination/docs/readme.md),
[popover](src/popover/docs/readme.md),
[position](src/position/docs/readme.md),
[progress bar](src/progressbar/docs/readme.md),
[rating](src/rating/docs/readme.md),
[tabs](src/tabs/docs/readme.md),
[time picker](src/timepicker/docs/readme.md),
[tooltip](src/tooltip/docs/readme.md),
[typeahead](src/typeahead/docs/readme.md).

Some settings have a badge:

- `$`: an AngularJS expression, instead of a string
- `B`: a boolean attribute, without a value
- `C`: can be configured for the whole application in a constant, such as `uibPaginationConfig`
- `readonly`: written by the component, for your application to read
- an eye: the component follows the changes of the expression

## Supported versions

|           |                                                                                            |
| --------- | ------------------------------------------------------------------------------------------ |
| AngularJS | 1.8.3 from the original team, and 1.10 from [this project](https://angularjs.notdead.dev/) |
| Bootstrap | 3.x. Bootstrap 4 and 5 have a different HTML and CSS: they are not supported.              |
| jQuery    | Optional. 2.2 and 3.x are tested.                                                          |
| Browsers  | The current versions of Chrome, Edge, Firefox and Safari                                   |

## Contribute

```shell
npm ci --ignore-scripts
npx playwright install chromium
npm test             # the specs, with several versions of AngularJS and jQuery
npm run site         # the examples, in build/site
npm run test:e2e     # the tests of the examples
npm run prettier
npm run lint
```

Report a vulnerability privately with a [security advisory](https://github.com/notdeaddev/angular-ui-bootstrap/security/advisories/new), not with an issue.

## Credits

UI Bootstrap was created by the [AngularUI team](https://github.com/angular-ui/bootstrap/graphs/contributors). It has the [MIT licence](LICENSE).
