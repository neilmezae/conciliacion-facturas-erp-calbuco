# Regla de conciliación por llave compuesta

Una factura de la planilla de control se concilia con el ERP cuando coinciden el código de proveedor y el folio (la llave compuesta) y además el monto_total. El folio por sí solo no identifica una factura: el mismo folio en proveedores distintos corresponde a registros independientes y no es un duplicado. Si la llave y el monto coinciden, la factura queda Conciliada y no requiere revisión humana.
