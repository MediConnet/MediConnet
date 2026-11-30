/**
 * Interruptores de funcionalidades que existen en el modelo de datos pero
 * todavia no estan implementadas de punta a punta.
 *
 * DELIVERY: las sucursales de farmacia y las tiendas de insumos tienen el campo
 * `has_delivery` en la base, pero no existe el servicio de pedidos a domicilio
 * ni en la app ni en el panel. Se oculta de la interfaz para no ofrecer algo que
 * no se puede cumplir. Los datos y los endpoints se mantienen intactos: cuando
 * se implemente, basta con poner esto en true.
 *
 * El mismo interruptor existe en la app movil, en
 * medi-conecct-app/src/core/config/constants.ts
 */
export const FEATURES = {
  DELIVERY: false,
  /**
   * Preferencias de notificacion del proveedor (nuevas resenas, contactos).
   * Los interruptores existian en los paneles de farmacia y ambulancia, pero no
   * se guardaban en ningun lado: salian de un mock y al moverlos solo cambiaba
   * el estado local, asi que volvian a su sitio al recargar. Se ocultan hasta
   * que haya donde persistirlos y algo que respete la preferencia al enviar.
   */
  NOTIFICATION_PREFERENCES: false,
} as const;
