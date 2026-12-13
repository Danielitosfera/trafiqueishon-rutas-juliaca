-- Filtro de pandoc: LaTeX -> Word con el estilo APA de los manuales.
--  * "Figura N" / "Tabla N" en negrita y el titulo en cursiva ENCIMA del elemento (igual que en el PDF);
--  * \autoref{...} pasa a ser el texto "Figura N" / "Tabla N";
--  * los entornos "nota" y "referencias" reciben su estilo de parrafo.
-- Se usa con:  pandoc -f latex-latex_macros ...
local etiquetas = {}
local nf, nt, ns = 0, 0, 0

local function estilo(nombre, bloques)
  return pandoc.Div(bloques, pandoc.Attr('', {}, { ['custom-style'] = nombre }))
end

local function rotulo(prefijo, n, titulo)
  return {
    estilo('Rotulo', { pandoc.Para({ pandoc.Strong({ pandoc.Str(prefijo .. ' ' .. n) }) }) }),
    estilo('TituloRotulo', { pandoc.Para({ pandoc.Emph(titulo) }) }),
  }
end

-- separa los \label (Span vacio con identificador) del texto del titulo
local function sacar_ids(inlines)
  local ids, limpio = {}, {}
  for _, i in ipairs(inlines) do
    if i.t == 'Span' and i.identifier ~= '' and #i.content == 0 then ids[#ids + 1] = i.identifier
    else limpio[#limpio + 1] = i end
  end
  return ids, limpio
end

local procesar

local function procesar_bloque(b, ids_div, salida)
  if b.t == 'Figure' then
    nf = nf + 1
    local ids, titulo = sacar_ids(pandoc.utils.blocks_to_inlines(b.caption.long))
    if b.identifier ~= '' then ids[#ids + 1] = b.identifier end
    for _, id in ipairs(ids_div or {}) do ids[#ids + 1] = id end
    for _, id in ipairs(ids) do etiquetas[id] = 'Figura ' .. nf end
    for _, r in ipairs(rotulo('Figura', nf, titulo)) do salida[#salida + 1] = r end
    for _, c in ipairs(procesar(b.content)) do salida[#salida + 1] = c end
    salida[#salida + 1] = pandoc.Para({})
  elseif b.t == 'Table' then
    nt = nt + 1
    local ids, titulo = sacar_ids(pandoc.utils.blocks_to_inlines(b.caption.long))
    if b.identifier ~= '' then ids[#ids + 1] = b.identifier end
    for _, id in ipairs(ids_div or {}) do ids[#ids + 1] = id end
    for _, id in ipairs(ids) do etiquetas[id] = 'Tabla ' .. nt end
    b.caption = pandoc.Caption({}, {})
    for _, r in ipairs(rotulo('Tabla', nt, titulo)) do salida[#salida + 1] = r end
    salida[#salida + 1] = b
  elseif b.t == 'Div' then
    local es_nota, es_ref = false, false
    for _, c in ipairs(b.classes) do if c == 'nota' then es_nota = true elseif c == 'referencias' then es_ref = true end end
    if es_nota or es_ref then
      b.attributes['custom-style'] = es_nota and 'Nota' or 'Referencia'
      salida[#salida + 1] = b
    else
      -- un Div con identificador que envuelve una tabla/figura: su id es la etiqueta de esa tabla/figura
      local pasa = nil
      if b.identifier ~= '' and #b.content >= 1 and (b.content[1].t == 'Table' or b.content[1].t == 'Figure') then pasa = { b.identifier } end
      local salida_div = {}
      for _, c in ipairs(b.content) do procesar_bloque(c, pasa, salida_div); pasa = nil end
      for _, c in ipairs(salida_div) do salida[#salida + 1] = c end   -- se desenvuelve: ya no hace falta el Div
    end
  elseif b.t == 'Header' then
    if b.level >= 2 then b.classes:insert('unnumbered')           -- solo los titulos de nivel 1 llevan numero (igual que el PDF)
    elseif not b.classes:includes('unnumbered') then
      ns = ns + 1
      if b.identifier ~= '' then etiquetas[b.identifier] = 'sección ' .. ns end
    end
    salida[#salida + 1] = b
  elseif b.t == 'BulletList' or b.t == 'OrderedList' then
    local items = b.t == 'BulletList' and b.content or b.content
    for i, item in ipairs(items) do items[i] = procesar(item) end
    salida[#salida + 1] = b
  else
    salida[#salida + 1] = b
  end
end

procesar = function(bloques)
  local salida = {}
  for _, b in ipairs(bloques) do procesar_bloque(b, nil, salida) end
  return salida
end

function Pandoc(doc)
  doc.blocks = procesar(doc.blocks)
  return doc:walk({
    Link = function(l)
      local ref = l.attributes['reference']
      if ref and etiquetas[ref] then return pandoc.Str(etiquetas[ref]) end
    end,
  })
end
