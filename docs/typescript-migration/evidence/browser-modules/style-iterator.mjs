CSSStyleDeclaration.prototype[Symbol.iterator] ??= function* properties() {
  for (let index = 0; index < this.length; index++) yield this[index]
}
