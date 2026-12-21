# Factura no encontrada y consulta incompleta

Una factura solo puede declararse no encontrada en el ERP después de leer todas las páginas del período. El ERP responde por páginas de hasta 20 facturas y admite 5 peticiones cada 10 segundos. Ante un error 429 o 500 se espera y se reintenta desde la última página leída. Si el error persiste, el caso queda como Consulta Incompleta y nunca como ausente, para evitar falsos ausentes. Toda factura no encontrada o con consulta incompleta pasa a la analista.
