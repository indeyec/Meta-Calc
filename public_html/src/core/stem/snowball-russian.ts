// Vendored Snowball Russian stemmer from jssnowball (ISC)
// https://github.com/mazko/jssnowball
// @ts-nocheck
/* eslint-disable */
class StringBuffer {
 get b() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$b') ? this._$esjava$b : this._$esjava$b = "";
 }
 set b(v) {
 this._$esjava$b = v;
 }
 length$esjava$0() {
 return this.b.length;
 }
 replace$esjava$3(start, end, str) {
 if (start === 0 && end === this.b.length) {
 this.b = str;
 } else {
 let left = this.b.substring(0, start), right = this.b.substring(end);
 this.b = left + str + right;
 }
 }
 substring$esjava$2(start, end) {
 return this.b.substring(start, end);
 }
 charAt$esjava$1(index) {
 return this.b.charCodeAt(index);
 }
 subSequence$esjava$2(start, end) {
 throw new Error("NotImpl: CharSequence::subSequence");
 }
 toString$esjava$0() {
 return this.b;
 }
 length(...args) {
 switch (args.length) {
 case 0:
 return this.length$esjava$0(...args);
 }
 return super.length(...args);
 }
 replace(...args) {
 switch (args.length) {
 case 3:
 return this.replace$esjava$3(...args);
 }
 return super.replace(...args);
 }
 substring(...args) {
 switch (args.length) {
 case 2:
 return this.substring$esjava$2(...args);
 }
 return super.substring(...args);
 }
 charAt(...args) {
 switch (args.length) {
 case 1:
 return this.charAt$esjava$1(...args);
 }
 return super.charAt(...args);
 }
 subSequence(...args) {
 switch (args.length) {
 case 2:
 return this.subSequence$esjava$2(...args);
 }
 return super.subSequence(...args);
 }
 toString(...args) {
 switch (args.length) {
 case 0:
 return this.toString$esjava$0(...args);
 }
 return super.toString(...args);
 }
}
class StringBuilder extends StringBuffer {
}
class Among {
 static toCharArray$esjava$1(s) {
 let sLength = s.length;
 let charArr = new Array(sLength);
 for (let i = 0; i < sLength; i++)
 charArr[i] = s.charCodeAt(i);
 return charArr;
 }
 constructor(s, substring_i, result, methodname, obj) {
 this.s = Among.toCharArray$esjava$1(s);
 this.substring_i = substring_i;
 this.result = result;
 this.method = methodname ? obj[methodname] : null;
 this.methodobject = obj;
 }
 get s() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$s') ? this._$esjava$s : this._$esjava$s = null;
 }
 set s(v) {
 this._$esjava$s = v;
 }
 get substring_i() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$substring_i') ? this._$esjava$substring_i : this._$esjava$substring_i = 0;
 }
 set substring_i(v) {
 this._$esjava$substring_i = v;
 }
 get result() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$result') ? this._$esjava$result : this._$esjava$result = 0;
 }
 set result(v) {
 this._$esjava$result = v;
 }
 get method() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$method') ? this._$esjava$method : this._$esjava$method = null;
 }
 set method(v) {
 this._$esjava$method = v;
 }
 get methodobject() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$methodobject') ? this._$esjava$methodobject : this._$esjava$methodobject = null;
 }
 set methodobject(v) {
 this._$esjava$methodobject = v;
 }
}
class SnowballProgram {
 constructor() {
 this.current = new StringBuffer();
 this.setCurrent$esjava$1("");
 }
 setCurrent$esjava$1(value) {
 this.current.replace(0, this.current.length(), value);
 this.cursor = 0;
 this.limit = this.current.length();
 this.limit_backward = 0;
 this.bra = this.cursor;
 this.ket = this.limit;
 }
 getCurrent$esjava$0() {
 let result = this.current.toString();
 this.current = new StringBuffer();
 return result;
 }
 get current() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$current') ? this._$esjava$current : this._$esjava$current = null;
 }
 set current(v) {
 this._$esjava$current = v;
 }
 get cursor() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$cursor') ? this._$esjava$cursor : this._$esjava$cursor = 0;
 }
 set cursor(v) {
 this._$esjava$cursor = v;
 }
 get limit() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$limit') ? this._$esjava$limit : this._$esjava$limit = 0;
 }
 set limit(v) {
 this._$esjava$limit = v;
 }
 get limit_backward() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$limit_backward') ? this._$esjava$limit_backward : this._$esjava$limit_backward = 0;
 }
 set limit_backward(v) {
 this._$esjava$limit_backward = v;
 }
 get bra() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$bra') ? this._$esjava$bra : this._$esjava$bra = 0;
 }
 set bra(v) {
 this._$esjava$bra = v;
 }
 get ket() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$ket') ? this._$esjava$ket : this._$esjava$ket = 0;
 }
 set ket(v) {
 this._$esjava$ket = v;
 }
 in_grouping$esjava$3(s, min, max) {
 if (this.cursor >= this.limit)
 return false;
 let ch = this.current.charAt(this.cursor);
 if (ch > max || ch < min)
 return false;
 ch -= min;
 if ((s[ch >> 3] & 0X1 << (ch & 0X7)) === 0)
 return false;
 this.cursor++;
 return true;
 }
 in_grouping_b$esjava$3(s, min, max) {
 if (this.cursor <= this.limit_backward)
 return false;
 let ch = this.current.charAt(this.cursor - 1);
 if (ch > max || ch < min)
 return false;
 ch -= min;
 if ((s[ch >> 3] & 0X1 << (ch & 0X7)) === 0)
 return false;
 this.cursor--;
 return true;
 }
 out_grouping$esjava$3(s, min, max) {
 if (this.cursor >= this.limit)
 return false;
 let ch = this.current.charAt(this.cursor);
 if (ch > max || ch < min) {
 this.cursor++;
 return true;
 }
 ch -= min;
 if ((s[ch >> 3] & 0X1 << (ch & 0X7)) === 0) {
 this.cursor++;
 return true;
 }
 return false;
 }
 out_grouping_b$esjava$3(s, min, max) {
 if (this.cursor <= this.limit_backward)
 return false;
 let ch = this.current.charAt(this.cursor - 1);
 if (ch > max || ch < min) {
 this.cursor--;
 return true;
 }
 ch -= min;
 if ((s[ch >> 3] & 0X1 << (ch & 0X7)) === 0) {
 this.cursor--;
 return true;
 }
 return false;
 }
 eq_s$esjava$1(s) {
 if (this.limit - this.cursor < s.length)
 return false;
 let i;
 for (i = 0; i !== s.length; i++) {
 if (this.current.charAt(this.cursor + i) !== s.charCodeAt(i))
 return false;
 }
 this.cursor += s.length;
 return true;
 }
 eq_s_b$esjava$1(s) {
 if (this.cursor - this.limit_backward < s.length)
 return false;
 let i;
 for (i = 0; i !== s.length; i++) {
 if (this.current.charAt(this.cursor - s.length + i) !== s.charCodeAt(i))
 return false;
 }
 this.cursor -= s.length;
 return true;
 }
 find_among$esjava$1(v) {
 let i = 0;
 let j = v.length;
 let c = this.cursor;
 let l = this.limit;
 let common_i = 0;
 let common_j = 0;
 let first_key_inspected = false;
 while (true) {
 let k = i + (j - i >> 1);
 let diff = 0;
 let common = common_i < common_j ? common_i : common_j;
 let w = v[k];
 let i2;
 for (i2 = common; i2 < w.s.length; i2++) {
 if (c + common === l) {
 diff = -1;
 break;
 }
 diff = this.current.charAt(c + common) - w.s[i2];
 if (diff !== 0)
 break;
 common++;
 }
 if (diff < 0) {
 j = k;
 common_j = common;
 } else {
 i = k;
 common_i = common;
 }
 if (j - i <= 1) {
 if (i > 0)
 break;
 if (j === i)
 break;
 if (first_key_inspected)
 break;
 first_key_inspected = true;
 }
 }
 while (true) {
 let w = v[i];
 if (common_i >= w.s.length) {
 this.cursor = c + w.s.length;
 if (w.method === null)
 return w.result;
 let res;
 res = w.method.call(w.methodobject);
 this.cursor = c + w.s.length;
 if (res)
 return w.result;
 }
 i = w.substring_i;
 if (i < 0)
 return 0;
 }
 }
 find_among_b$esjava$1(v) {
 let i = 0;
 let j = v.length;
 let c = this.cursor;
 let lb = this.limit_backward;
 let common_i = 0;
 let common_j = 0;
 let first_key_inspected = false;
 while (true) {
 let k = i + (j - i >> 1);
 let diff = 0;
 let common = common_i < common_j ? common_i : common_j;
 let w = v[k];
 let i2;
 for (i2 = w.s.length - 1 - common; i2 >= 0; i2--) {
 if (c - common === lb) {
 diff = -1;
 break;
 }
 diff = this.current.charAt(c - 1 - common) - w.s[i2];
 if (diff !== 0)
 break;
 common++;
 }
 if (diff < 0) {
 j = k;
 common_j = common;
 } else {
 i = k;
 common_i = common;
 }
 if (j - i <= 1) {
 if (i > 0)
 break;
 if (j === i)
 break;
 if (first_key_inspected)
 break;
 first_key_inspected = true;
 }
 }
 while (true) {
 let w = v[i];
 if (common_i >= w.s.length) {
 this.cursor = c - w.s.length;
 if (w.method === null)
 return w.result;
 let res;
 res = w.method.call(w.methodobject);
 this.cursor = c - w.s.length;
 if (res)
 return w.result;
 }
 i = w.substring_i;
 if (i < 0)
 return 0;
 }
 }
 replace_s$esjava$3(c_bra, c_ket, s) {
 let adjustment = s.length - (c_ket - c_bra);
 this.current.replace(c_bra, c_ket, s);
 this.limit += adjustment;
 if (this.cursor >= c_ket)
 this.cursor += adjustment;
 else if (this.cursor > c_bra)
 this.cursor = c_bra;
 return adjustment;
 }
 slice_check$esjava$0() {
 if (this.bra < 0 || this.bra > this.ket || this.ket > this.limit || this.limit > this.current.length()) {
 throw new Error("Snowball: faulty slice operation");
 }
 }
 slice_from$esjava$1(s) {
 this.slice_check$esjava$0();
 this.replace_s$esjava$3(this.bra, this.ket, s);
 }
 slice_del$esjava$0() {
 this.slice_from$esjava$1("");
 }
 insert$esjava$3(c_bra, c_ket, s) {
 let adjustment = this.replace_s$esjava$3(c_bra, c_ket, s);
 if (c_bra <= this.bra)
 this.bra += adjustment;
 if (c_bra <= this.ket)
 this.ket += adjustment;
 }
 slice_to$esjava$1(s) {
 this.slice_check$esjava$0();
 s.replace(0, s.length(), this.current.substring(this.bra, this.ket));
 return s;
 }
 setCurrent(...args) {
 switch (args.length) {
 case 1:
 return this.setCurrent$esjava$1(...args);
 }
 return super.setCurrent(...args);
 }
 getCurrent(...args) {
 switch (args.length) {
 case 0:
 return this.getCurrent$esjava$0(...args);
 }
 return super.getCurrent(...args);
 }
 in_grouping(...args) {
 switch (args.length) {
 case 3:
 return this.in_grouping$esjava$3(...args);
 }
 return super.in_grouping(...args);
 }
 in_grouping_b(...args) {
 switch (args.length) {
 case 3:
 return this.in_grouping_b$esjava$3(...args);
 }
 return super.in_grouping_b(...args);
 }
 out_grouping(...args) {
 switch (args.length) {
 case 3:
 return this.out_grouping$esjava$3(...args);
 }
 return super.out_grouping(...args);
 }
 out_grouping_b(...args) {
 switch (args.length) {
 case 3:
 return this.out_grouping_b$esjava$3(...args);
 }
 return super.out_grouping_b(...args);
 }
 eq_s(...args) {
 switch (args.length) {
 case 1:
 return this.eq_s$esjava$1(...args);
 }
 return super.eq_s(...args);
 }
 eq_s_b(...args) {
 switch (args.length) {
 case 1:
 return this.eq_s_b$esjava$1(...args);
 }
 return super.eq_s_b(...args);
 }
 find_among(...args) {
 switch (args.length) {
 case 1:
 return this.find_among$esjava$1(...args);
 }
 return super.find_among(...args);
 }
 find_among_b(...args) {
 switch (args.length) {
 case 1:
 return this.find_among_b$esjava$1(...args);
 }
 return super.find_among_b(...args);
 }
 replace_s(...args) {
 switch (args.length) {
 case 3:
 return this.replace_s$esjava$3(...args);
 }
 return super.replace_s(...args);
 }
 slice_check(...args) {
 switch (args.length) {
 case 0:
 return this.slice_check$esjava$0(...args);
 }
 return super.slice_check(...args);
 }
 slice_from(...args) {
 switch (args.length) {
 case 1:
 return this.slice_from$esjava$1(...args);
 }
 return super.slice_from(...args);
 }
 slice_del(...args) {
 switch (args.length) {
 case 0:
 return this.slice_del$esjava$0(...args);
 }
 return super.slice_del(...args);
 }
 insert(...args) {
 switch (args.length) {
 case 3:
 return this.insert$esjava$3(...args);
 }
 return super.insert(...args);
 }
 slice_to(...args) {
 switch (args.length) {
 case 1:
 return this.slice_to$esjava$1(...args);
 }
 return super.slice_to(...args);
 }
}
class SnowballStemmer extends SnowballProgram {
 stem$esjava$0() {
 throw 'NotImpl < stem$esjava$0 >';
 }
 stem(...args) {
 switch (args.length) {
 case 0:
 return this.stem$esjava$0(...args);
 }
 return super.stem(...args);
 }
}
class russianStemmer extends SnowballStemmer {
 static get a_0() {
 delete russianStemmer.a_0;
 return russianStemmer.a_0 = [
 new Among("\u0432", -1, 1),
 new Among("\u0438\u0432", 0, 2),
 new Among("\u044B\u0432", 0, 2),
 new Among("\u0432\u0448\u0438", -1, 1),
 new Among("\u0438\u0432\u0448\u0438", 3, 2),
 new Among("\u044B\u0432\u0448\u0438", 3, 2),
 new Among("\u0432\u0448\u0438\u0441\u044C", -1, 1),
 new Among("\u0438\u0432\u0448\u0438\u0441\u044C", 6, 2),
 new Among("\u044B\u0432\u0448\u0438\u0441\u044C", 6, 2)
 ];
 }
 static get a_1() {
 delete russianStemmer.a_1;
 return russianStemmer.a_1 = [
 new Among("\u0435\u0435", -1, 1),
 new Among("\u0438\u0435", -1, 1),
 new Among("\u043E\u0435", -1, 1),
 new Among("\u044B\u0435", -1, 1),
 new Among("\u0438\u043C\u0438", -1, 1),
 new Among("\u044B\u043C\u0438", -1, 1),
 new Among("\u0435\u0439", -1, 1),
 new Among("\u0438\u0439", -1, 1),
 new Among("\u043E\u0439", -1, 1),
 new Among("\u044B\u0439", -1, 1),
 new Among("\u0435\u043C", -1, 1),
 new Among("\u0438\u043C", -1, 1),
 new Among("\u043E\u043C", -1, 1),
 new Among("\u044B\u043C", -1, 1),
 new Among("\u0435\u0433\u043E", -1, 1),
 new Among("\u043E\u0433\u043E", -1, 1),
 new Among("\u0435\u043C\u0443", -1, 1),
 new Among("\u043E\u043C\u0443", -1, 1),
 new Among("\u0438\u0445", -1, 1),
 new Among("\u044B\u0445", -1, 1),
 new Among("\u0435\u044E", -1, 1),
 new Among("\u043E\u044E", -1, 1),
 new Among("\u0443\u044E", -1, 1),
 new Among("\u044E\u044E", -1, 1),
 new Among("\u0430\u044F", -1, 1),
 new Among("\u044F\u044F", -1, 1)
 ];
 }
 static get a_2() {
 delete russianStemmer.a_2;
 return russianStemmer.a_2 = [
 new Among("\u0435\u043C", -1, 1),
 new Among("\u043D\u043D", -1, 1),
 new Among("\u0432\u0448", -1, 1),
 new Among("\u0438\u0432\u0448", 2, 2),
 new Among("\u044B\u0432\u0448", 2, 2),
 new Among("\u0449", -1, 1),
 new Among("\u044E\u0449", 5, 1),
 new Among("\u0443\u044E\u0449", 6, 2)
 ];
 }
 static get a_3() {
 delete russianStemmer.a_3;
 return russianStemmer.a_3 = [
 new Among("\u0441\u044C", -1, 1),
 new Among("\u0441\u044F", -1, 1)
 ];
 }
 static get a_4() {
 delete russianStemmer.a_4;
 return russianStemmer.a_4 = [
 new Among("\u043B\u0430", -1, 1),
 new Among("\u0438\u043B\u0430", 0, 2),
 new Among("\u044B\u043B\u0430", 0, 2),
 new Among("\u043D\u0430", -1, 1),
 new Among("\u0435\u043D\u0430", 3, 2),
 new Among("\u0435\u0442\u0435", -1, 1),
 new Among("\u0438\u0442\u0435", -1, 2),
 new Among("\u0439\u0442\u0435", -1, 1),
 new Among("\u0435\u0439\u0442\u0435", 7, 2),
 new Among("\u0443\u0439\u0442\u0435", 7, 2),
 new Among("\u043B\u0438", -1, 1),
 new Among("\u0438\u043B\u0438", 10, 2),
 new Among("\u044B\u043B\u0438", 10, 2),
 new Among("\u0439", -1, 1),
 new Among("\u0435\u0439", 13, 2),
 new Among("\u0443\u0439", 13, 2),
 new Among("\u043B", -1, 1),
 new Among("\u0438\u043B", 16, 2),
 new Among("\u044B\u043B", 16, 2),
 new Among("\u0435\u043C", -1, 1),
 new Among("\u0438\u043C", -1, 2),
 new Among("\u044B\u043C", -1, 2),
 new Among("\u043D", -1, 1),
 new Among("\u0435\u043D", 22, 2),
 new Among("\u043B\u043E", -1, 1),
 new Among("\u0438\u043B\u043E", 24, 2),
 new Among("\u044B\u043B\u043E", 24, 2),
 new Among("\u043D\u043E", -1, 1),
 new Among("\u0435\u043D\u043E", 27, 2),
 new Among("\u043D\u043D\u043E", 27, 1),
 new Among("\u0435\u0442", -1, 1),
 new Among("\u0443\u0435\u0442", 30, 2),
 new Among("\u0438\u0442", -1, 2),
 new Among("\u044B\u0442", -1, 2),
 new Among("\u044E\u0442", -1, 1),
 new Among("\u0443\u044E\u0442", 34, 2),
 new Among("\u044F\u0442", -1, 2),
 new Among("\u043D\u044B", -1, 1),
 new Among("\u0435\u043D\u044B", 37, 2),
 new Among("\u0442\u044C", -1, 1),
 new Among("\u0438\u0442\u044C", 39, 2),
 new Among("\u044B\u0442\u044C", 39, 2),
 new Among("\u0435\u0448\u044C", -1, 1),
 new Among("\u0438\u0448\u044C", -1, 2),
 new Among("\u044E", -1, 2),
 new Among("\u0443\u044E", 44, 2)
 ];
 }
 static get a_5() {
 delete russianStemmer.a_5;
 return russianStemmer.a_5 = [
 new Among("\u0430", -1, 1),
 new Among("\u0435\u0432", -1, 1),
 new Among("\u043E\u0432", -1, 1),
 new Among("\u0435", -1, 1),
 new Among("\u0438\u0435", 3, 1),
 new Among("\u044C\u0435", 3, 1),
 new Among("\u0438", -1, 1),
 new Among("\u0435\u0438", 6, 1),
 new Among("\u0438\u0438", 6, 1),
 new Among("\u0430\u043C\u0438", 6, 1),
 new Among("\u044F\u043C\u0438", 6, 1),
 new Among("\u0438\u044F\u043C\u0438", 10, 1),
 new Among("\u0439", -1, 1),
 new Among("\u0435\u0439", 12, 1),
 new Among("\u0438\u0435\u0439", 13, 1),
 new Among("\u0438\u0439", 12, 1),
 new Among("\u043E\u0439", 12, 1),
 new Among("\u0430\u043C", -1, 1),
 new Among("\u0435\u043C", -1, 1),
 new Among("\u0438\u0435\u043C", 18, 1),
 new Among("\u043E\u043C", -1, 1),
 new Among("\u044F\u043C", -1, 1),
 new Among("\u0438\u044F\u043C", 21, 1),
 new Among("\u043E", -1, 1),
 new Among("\u0443", -1, 1),
 new Among("\u0430\u0445", -1, 1),
 new Among("\u044F\u0445", -1, 1),
 new Among("\u0438\u044F\u0445", 26, 1),
 new Among("\u044B", -1, 1),
 new Among("\u044C", -1, 1),
 new Among("\u044E", -1, 1),
 new Among("\u0438\u044E", 30, 1),
 new Among("\u044C\u044E", 30, 1),
 new Among("\u044F", -1, 1),
 new Among("\u0438\u044F", 33, 1),
 new Among("\u044C\u044F", 33, 1)
 ];
 }
 static get a_6() {
 delete russianStemmer.a_6;
 return russianStemmer.a_6 = [
 new Among("\u043E\u0441\u0442", -1, 1),
 new Among("\u043E\u0441\u0442\u044C", -1, 1)
 ];
 }
 static get a_7() {
 delete russianStemmer.a_7;
 return russianStemmer.a_7 = [
 new Among("\u0435\u0439\u0448\u0435", -1, 1),
 new Among("\u043D", -1, 2),
 new Among("\u0435\u0439\u0448", -1, 1),
 new Among("\u044C", -1, 3)
 ];
 }
 static get g_v() {
 delete russianStemmer.g_v;
 return russianStemmer.g_v = [
 33,
 65,
 8,
 232
 ];
 }
 get I_p2() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$I_p2') ? this._$esjava$I_p2 : this._$esjava$I_p2 = 0;
 }
 set I_p2(v) {
 this._$esjava$I_p2 = v;
 }
 get I_pV() {
 return Object.prototype.hasOwnProperty.call(this, '_$esjava$I_pV') ? this._$esjava$I_pV : this._$esjava$I_pV = 0;
 }
 set I_pV(v) {
 this._$esjava$I_pV = v;
 }
 r_mark_regions$esjava$0() {
 let v_1;
 this.I_pV = this.limit;
 this.I_p2 = this.limit;
 v_1 = this.cursor;
 lab0:
 do {
 golab1:
 while (true) {
 lab2:
 do {
 if (!this.in_grouping$esjava$3(russianStemmer.g_v, 1072, 1103)) {
 break lab2;
 }
 break golab1;
 } while (false);
 if (this.cursor >= this.limit) {
 break lab0;
 }
 this.cursor++;
 }
 this.I_pV = this.cursor;
 golab3:
 while (true) {
 lab4:
 do {
 if (!this.out_grouping$esjava$3(russianStemmer.g_v, 1072, 1103)) {
 break lab4;
 }
 break golab3;
 } while (false);
 if (this.cursor >= this.limit) {
 break lab0;
 }
 this.cursor++;
 }
 golab5:
 while (true) {
 lab6:
 do {
 if (!this.in_grouping$esjava$3(russianStemmer.g_v, 1072, 1103)) {
 break lab6;
 }
 break golab5;
 } while (false);
 if (this.cursor >= this.limit) {
 break lab0;
 }
 this.cursor++;
 }
 golab7:
 while (true) {
 lab8:
 do {
 if (!this.out_grouping$esjava$3(russianStemmer.g_v, 1072, 1103)) {
 break lab8;
 }
 break golab7;
 } while (false);
 if (this.cursor >= this.limit) {
 break lab0;
 }
 this.cursor++;
 }
 this.I_p2 = this.cursor;
 } while (false);
 this.cursor = v_1;
 return true;
 }
 r_R2$esjava$0() {
 if (!(this.I_p2 <= this.cursor)) {
 return false;
 }
 return true;
 }
 r_perfective_gerund$esjava$0() {
 let among_var;
 let v_1;
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_0);
 if (among_var === 0) {
 return false;
 }
 this.bra = this.cursor;
 switch (among_var) {
 case 0:
 return false;
 case 1:
 lab0:
 do {
 v_1 = this.limit - this.cursor;
 lab1:
 do {
 if (!this.eq_s_b$esjava$1("\u0430")) {
 break lab1;
 }
 break lab0;
 } while (false);
 this.cursor = this.limit - v_1;
 if (!this.eq_s_b$esjava$1("\u044F")) {
 return false;
 }
 } while (false);
 this.slice_del$esjava$0();
 break;
 case 2:
 this.slice_del$esjava$0();
 break;
 }
 return true;
 }
 r_adjective$esjava$0() {
 let among_var;
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_1);
 if (among_var === 0) {
 return false;
 }
 this.bra = this.cursor;
 switch (among_var) {
 case 0:
 return false;
 case 1:
 this.slice_del$esjava$0();
 break;
 }
 return true;
 }
 r_adjectival$esjava$0() {
 let among_var;
 let v_1;
 let v_2;
 if (!this.r_adjective$esjava$0()) {
 return false;
 }
 v_1 = this.limit - this.cursor;
 lab0:
 do {
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_2);
 if (among_var === 0) {
 this.cursor = this.limit - v_1;
 break lab0;
 }
 this.bra = this.cursor;
 switch (among_var) {
 case 0:
 this.cursor = this.limit - v_1;
 break lab0;
 case 1:
 lab1:
 do {
 v_2 = this.limit - this.cursor;
 lab2:
 do {
 if (!this.eq_s_b$esjava$1("\u0430")) {
 break lab2;
 }
 break lab1;
 } while (false);
 this.cursor = this.limit - v_2;
 if (!this.eq_s_b$esjava$1("\u044F")) {
 this.cursor = this.limit - v_1;
 break lab0;
 }
 } while (false);
 this.slice_del$esjava$0();
 break;
 case 2:
 this.slice_del$esjava$0();
 break;
 }
 } while (false);
 return true;
 }
 r_reflexive$esjava$0() {
 let among_var;
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_3);
 if (among_var === 0) {
 return false;
 }
 this.bra = this.cursor;
 switch (among_var) {
 case 0:
 return false;
 case 1:
 this.slice_del$esjava$0();
 break;
 }
 return true;
 }
 r_verb$esjava$0() {
 let among_var;
 let v_1;
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_4);
 if (among_var === 0) {
 return false;
 }
 this.bra = this.cursor;
 switch (among_var) {
 case 0:
 return false;
 case 1:
 lab0:
 do {
 v_1 = this.limit - this.cursor;
 lab1:
 do {
 if (!this.eq_s_b$esjava$1("\u0430")) {
 break lab1;
 }
 break lab0;
 } while (false);
 this.cursor = this.limit - v_1;
 if (!this.eq_s_b$esjava$1("\u044F")) {
 return false;
 }
 } while (false);
 this.slice_del$esjava$0();
 break;
 case 2:
 this.slice_del$esjava$0();
 break;
 }
 return true;
 }
 r_noun$esjava$0() {
 let among_var;
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_5);
 if (among_var === 0) {
 return false;
 }
 this.bra = this.cursor;
 switch (among_var) {
 case 0:
 return false;
 case 1:
 this.slice_del$esjava$0();
 break;
 }
 return true;
 }
 r_derivational$esjava$0() {
 let among_var;
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_6);
 if (among_var === 0) {
 return false;
 }
 this.bra = this.cursor;
 if (!this.r_R2$esjava$0()) {
 return false;
 }
 switch (among_var) {
 case 0:
 return false;
 case 1:
 this.slice_del$esjava$0();
 break;
 }
 return true;
 }
 r_tidy_up$esjava$0() {
 let among_var;
 this.ket = this.cursor;
 among_var = this.find_among_b$esjava$1(russianStemmer.a_7);
 if (among_var === 0) {
 return false;
 }
 this.bra = this.cursor;
 switch (among_var) {
 case 0:
 return false;
 case 1:
 this.slice_del$esjava$0();
 this.ket = this.cursor;
 if (!this.eq_s_b$esjava$1("\u043D")) {
 return false;
 }
 this.bra = this.cursor;
 if (!this.eq_s_b$esjava$1("\u043D")) {
 return false;
 }
 this.slice_del$esjava$0();
 break;
 case 2:
 if (!this.eq_s_b$esjava$1("\u043D")) {
 return false;
 }
 this.slice_del$esjava$0();
 break;
 case 3:
 this.slice_del$esjava$0();
 break;
 }
 return true;
 }
 stem$esjava$0() {
 let v_1;
 let v_2;
 let v_3;
 let v_4;
 let v_5;
 let v_6;
 let v_7;
 let v_8;
 let v_9;
 let v_10;
 v_1 = this.cursor;
 lab0:
 do {
 if (!this.r_mark_regions$esjava$0()) {
 break lab0;
 }
 } while (false);
 this.cursor = v_1;
 this.limit_backward = this.cursor;
 this.cursor = this.limit;
 v_2 = this.limit - this.cursor;
 if (this.cursor < this.I_pV) {
 return false;
 }
 this.cursor = this.I_pV;
 v_3 = this.limit_backward;
 this.limit_backward = this.cursor;
 this.cursor = this.limit - v_2;
 v_4 = this.limit - this.cursor;
 lab1:
 do {
 lab2:
 do {
 v_5 = this.limit - this.cursor;
 lab3:
 do {
 if (!this.r_perfective_gerund$esjava$0()) {
 break lab3;
 }
 break lab2;
 } while (false);
 this.cursor = this.limit - v_5;
 v_6 = this.limit - this.cursor;
 lab4:
 do {
 if (!this.r_reflexive$esjava$0()) {
 this.cursor = this.limit - v_6;
 break lab4;
 }
 } while (false);
 lab5:
 do {
 v_7 = this.limit - this.cursor;
 lab6:
 do {
 if (!this.r_adjectival$esjava$0()) {
 break lab6;
 }
 break lab5;
 } while (false);
 this.cursor = this.limit - v_7;
 lab7:
 do {
 if (!this.r_verb$esjava$0()) {
 break lab7;
 }
 break lab5;
 } while (false);
 this.cursor = this.limit - v_7;
 if (!this.r_noun$esjava$0()) {
 break lab1;
 }
 } while (false);
 } while (false);
 } while (false);
 this.cursor = this.limit - v_4;
 v_8 = this.limit - this.cursor;
 lab8:
 do {
 this.ket = this.cursor;
 if (!this.eq_s_b$esjava$1("\u0438")) {
 this.cursor = this.limit - v_8;
 break lab8;
 }
 this.bra = this.cursor;
 this.slice_del$esjava$0();
 } while (false);
 v_9 = this.limit - this.cursor;
 lab9:
 do {
 if (!this.r_derivational$esjava$0()) {
 break lab9;
 }
 } while (false);
 this.cursor = this.limit - v_9;
 v_10 = this.limit - this.cursor;
 lab10:
 do {
 if (!this.r_tidy_up$esjava$0()) {
 break lab10;
 }
 } while (false);
 this.cursor = this.limit - v_10;
 this.limit_backward = v_3;
 this.cursor = this.limit_backward;
 return true;
 }
 stem(...args) {
 switch (args.length) {
 case 0:
 return this.stem$esjava$0(...args);
 }
 return super.stem(...args);
 }
}

const russianStemmerInstance = new russianStemmer();

export function stemRussianWord(word: string): string {
  russianStemmerInstance.setCurrent$esjava$1(word);
  russianStemmerInstance.stem$esjava$0();
  return russianStemmerInstance.getCurrent$esjava$0();
}
