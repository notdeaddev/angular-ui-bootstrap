describe('typeaheadHighlight', function () {

  var highlightFilter, $log, $sce, logSpy;

  beforeEach(module('ui.bootstrap.typeahead'));

  beforeEach(inject(function(_$log_, _$sce_) {
    $log = _$log_;
    $sce = _$sce_;
    logSpy = spyOn($log, 'warn');
  }));

  beforeEach(inject(function(uibTypeaheadHighlightFilter) {
    highlightFilter = uibTypeaheadHighlightFilter;
  }));

  it('should higlight a match', function() {
    expect($sce.getTrustedHtml(highlightFilter('before match after', 'match'))).toEqual('before <strong>match</strong> after');
  });

  it('should higlight a match with mixed case', function() {
    expect($sce.getTrustedHtml(highlightFilter('before MaTch after', 'match'))).toEqual('before <strong>MaTch</strong> after');
  });

  it('should higlight all matches', function() {
    expect($sce.getTrustedHtml(highlightFilter('before MaTch after match', 'match'))).toEqual('before <strong>MaTch</strong> after <strong>match</strong>');
  });

  it('should do nothing if no match', function() {
    expect($sce.getTrustedHtml(highlightFilter('before match after', 'nomatch'))).toEqual('before match after');
  });

  it('should do nothing if no or empty query', function() {
    expect($sce.getTrustedHtml(highlightFilter('before match after', ''))).toEqual('before match after');
    expect($sce.getTrustedHtml(highlightFilter('before match after', null))).toEqual('before match after');
    expect($sce.getTrustedHtml(highlightFilter('before match after', undefined))).toEqual('before match after');
  });

  it('issue 316 - should work correctly for regexp reserved words', function() {
    expect($sce.getTrustedHtml(highlightFilter('before (match after', '(match'))).toEqual('before <strong>(match</strong> after');
  });

  it('issue 1777 - should work correctly with numeric values', function() {
    expect($sce.getTrustedHtml(highlightFilter(123, '2'))).toEqual('1<strong>2</strong>3');
  });

  it('should show HTML as text, with a warning, when ngSanitize is not present', function() {
    expect($sce.getTrustedHtml(highlightFilter('<img src=x onerror="a()"> & match', 'match')))
      .toEqual('&lt;img src=x onerror="a()"&gt; & <strong>match</strong>');
    expect($sce.getTrustedHtml(highlightFilter('<i>match</i>', ''))).toEqual('&lt;i&gt;match&lt;/i&gt;');
    expect($sce.getTrustedHtml(highlightFilter('a <b> c', '<B>'))).toEqual('a <strong>&lt;b&gt;</strong> c');
    expect(logSpy).toHaveBeenCalledTimes(3);
  });

  describe('shown with ng-bind-html, without ngSanitize', function() {
    var render;

    beforeEach(inject(function($compile, $rootScope) {
      render = function(label, query) {
        $rootScope.label = label;
        $rootScope.query = query;
        var element = $compile('<a ng-bind-html="label | uibTypeaheadHighlight:query"></a>')($rootScope);
        $rootScope.$digest();
        return element;
      };
    }));

    it('should show entities as the characters that they represent', function() {
      expect(render('R&amp;D', '').text()).toBe('R&D');
      expect(render('R&amp;D', 'd').html()).toBe('R&amp;<strong>D</strong>');
      expect(render('caf&eacute; &#233; &lt;b&gt;', 'caf').text()).toBe('caf\u00e9 \u00e9 <b>');
      expect(render('a & b', '').text()).toBe('a & b');
      expect(render('a & b', 'amp').html()).toBe('a &amp; b');
      expect(render('a & b', '&').html()).toBe('a <strong>&amp;</strong> b');
      expect(logSpy).not.toHaveBeenCalled();
    });

    it('should never create another element than <strong>', function() {
      var labels = [
        '<img src=x onerror=a()>',
        '&lt;img src=x onerror=a()&gt;',
        '&ltimg src=x onerror=a()&gt',
        '&amp;lt;img src=x onerror=a()&amp;gt;',
        '&#60;img src=x onerror=a()&#62;',
        '&#x3c;img src=x onerror=a()&#x3E;',
        '&<img src=x onerror=a()>;',
        '&lt;<img src=x onerror=a()>&gt;',
        '</a><!--<img src=x onerror=a()>--><![CDATA[<img src=x onerror=a()>]]>',
        '<strong onclick=a()>img</strong>'
      ];
      var queries = ['', '<', '>', '&', ';', '&lt;', '<img', '&lt;img', 'lt', 'l', 't;', '#', '60', 'x3c', 'img', '!', '/', '<strong', ' '];

      labels.forEach(function(label) {
        var text = render(label, '').text();
        queries.forEach(function(query) {
          var element = render(label, query);
          var description = label + ' with the query ' + query;
          expect(element.find('*').not('strong').length).withContext(description).toBe(0);
          Array.from(element.find('strong')).forEach(function(strong) {
            expect(strong.attributes.length).withContext(description).toBe(0);
          });
          expect(element.contents().filter(function() { return this.nodeType === 8; }).length).withContext(description).toBe(0);
        });
        expect(text).toContain('img');
      });
    });
  });

  it('should not need a quadratic time to find HTML in a long label', function() {
    var start = Date.now();
    highlightFilter(new Array(100000).join('<'), 'match');
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it('should accept a missing label', function() {
    expect(highlightFilter(undefined, 'match')).toBeUndefined();
    expect(highlightFilter(null, '')).toBeNull();
  });
});
