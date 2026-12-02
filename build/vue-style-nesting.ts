import postcss from 'postcss'
import nested from 'postcss-nested'

/**
 * The portal's older components nest with `&__element` (BEM), which native CSS nesting does not allow and which
 * Tailwind 4's Lightning CSS therefore mangles. This flattens the nesting in every `<style>` block of a .vue file
 * before Vue and Tailwind see it. New styles should use plain CSS or utilities; delete this plugin once no component
 * uses `&__x` or `&-x` any more (`grep -rn "&[_-]" app --include='*.vue'`).
 */
export function vueStyleNesting() {
  return {
    name: 'portal:vue-style-nesting',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (!id.endsWith('.vue') || !code.includes('<style')) return null
      const out = code.replace(
        /(<style(?![^>]*\blang="(?!css|postcss)[^"]*")[^>]*>)([\s\S]*?)(<\/style>)/g,
        (match: string, open: string, css: string, close: string) => {
          if (!/&[_-]/.test(css) && !/^\s*&/m.test(css)) return match
          // @reference stays first and untouched; postcss-nested only rewrites rules.
          return open + postcss([nested()]).process(css, { from: undefined }).css + close
        },
      )
      return out === code ? null : { code: out, map: null }
    },
  }
}
