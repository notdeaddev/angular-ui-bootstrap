describe('multi map', function() {
  var multiMap;

  beforeEach(module('ui.bootstrap.multiMap'));
  beforeEach(inject(function($$multiMap) {
    multiMap = $$multiMap.createNew();
  }));

  it('should add and remove objects by key', function() {
    multiMap.put('foo', 'bar');

    expect(multiMap.get('foo')).toEqual(['bar']);

    multiMap.put('foo', 'baz');

    expect(multiMap.get('foo')).toEqual(['bar', 'baz']);

    multiMap.remove('foo', 'bar');

    expect(multiMap.get('foo')).toEqual(['baz']);

    multiMap.remove('foo', 'baz');

    expect(multiMap.hasKey('foo')).toBe(false);
  });

  it('should support elements as keys', function() {
    var first = document.createElement('div');
    var second = document.createElement('div');
    multiMap.put(first, 'foo');
    multiMap.put(second, 'bar');

    expect(multiMap.get(first)).toEqual(['foo']);
    expect(multiMap.get(second)).toEqual(['bar']);
    expect(multiMap.keys()).toEqual([first, second]);

    multiMap.remove(first, 'foo');

    expect(multiMap.hasKey(first)).toBe(false);
    expect(multiMap.get(second)).toEqual(['bar']);
  });

  it('should support getting the keys', function() {
    multiMap.put('foo', 'bar');
    multiMap.put('baz', 'boo');

    expect(multiMap.keys()).toEqual(['foo', 'baz']);
  });

  it('should return all entries', function() {
    multiMap.put('foo', 'bar');
    multiMap.put('foo', 'bar2');
    multiMap.put('baz', 'boo');

    expect(multiMap.entries()).toEqual([
      {
        key: 'foo',
        value: ['bar', 'bar2']
      },
      {
        key: 'baz',
        value: ['boo']
      }
    ]);
  });

  it('should preserve semantic of an empty key', function() {
    expect(multiMap.get('key')).toBeUndefined();
  });

  it('should respect removal of non-existing elements', function() {
    expect(multiMap.remove('foo', 'bar')).toBeUndefined();
  });
});
